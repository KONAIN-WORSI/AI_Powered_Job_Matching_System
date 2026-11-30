import json
import logging
import os
from urllib.parse import urlparse

import requests
import cloudinary.uploader
from cloudinary.exceptions import Error as CloudinaryError
from django.http import StreamingHttpResponse
from django.shortcuts import get_object_or_404
from django.utils.http import content_disposition_header
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from apps.accounts.permissions import IsJobSeeker
from .models import Resume
from apps.accounts.models import JobSeekerProfile
from .services import process_resume_file, process_resume_file_steps
from .serializers import ResumeUploadSerializer, ResumeDetailSerializer
from rest_framework import generics

logger = logging.getLogger(__name__)


class ResumeUploadView(APIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def post(self, request):
        serializer = ResumeUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        file_obj = serializer.validated_data['file']
        is_primary = serializer.validated_data['is_primary']

        try:
            job_seeker = request.user.jobseekerprofile
        except JobSeekerProfile.DoesNotExist:
            return Response(
                {"error": "Job seeker profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            ml_data = process_resume_file(file_obj)
            
            # Rewind the uploaded file after parsing it.
            file_obj.seek(0)

            resume = Resume.objects.create(
                job_seeker=job_seeker,
                file=file_obj,
                is_primary=is_primary,
                **ml_data,
                )

            if is_primary:
                Resume.objects.filter(job_seeker=job_seeker).exclude(pk=resume.pk).update(is_primary=False)

            public_id = getattr(file_obj.file, '_cloudinary_public_id', None) or getattr(
                file_obj.file,
                'cloudinary_public_id',
                None,
            )
            if public_id:
                resume.cloudinary_public_id = public_id
                resume.save()
            
            return Response(
                {
                    "message": "Successfully uploaded the resume",
                    "payload": ResumeDetailSerializer(resume).data,
                },
                status=status.HTTP_201_CREATED,
            )

        except CloudinaryError:
            logger.exception('Cloudinary storage is unavailable for resume upload.')
            return Response(
                {"error": "Cloudinary storage is unreachable. Check your internet or DNS connection and retry."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        except ValueError as e:
            # Catch specific parsing errors (e.g., bad PDF)
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        except Exception:
            return Response(
                {"error": "An internal error occurred during processing."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class ResumeUploadProgressView(ResumeUploadView):
    def post(self, request):
        serializer = ResumeUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            job_seeker = request.user.jobseekerprofile
        except JobSeekerProfile.DoesNotExist:
            return Response(
                {"error": "Job seeker profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        response = StreamingHttpResponse(
            self.stream_upload(
                serializer.validated_data['file'],
                serializer.validated_data['is_primary'],
                job_seeker,
            ),
            content_type='text/event-stream',
        )
        response['Cache-Control'] = 'no-cache, no-transform'
        response['X-Accel-Buffering'] = 'no'
        return response

    @staticmethod
    def stream_event(event_type, **payload):
        event = {'type': event_type, **payload}
        return f'data: {json.dumps(event)}\n\n'

    def stream_upload(self, file_obj, is_primary, job_seeker):
        try:
            processing = process_resume_file_steps(file_obj)
            while True:
                try:
                    stage = next(processing)
                except StopIteration as complete:
                    ml_data = complete.value
                    break
                yield self.stream_event('stage', stage=stage)

            yield self.stream_event('stage', stage='save_resume')
            file_obj.seek(0)
            resume = Resume.objects.create(
                job_seeker=job_seeker,
                file=file_obj,
                is_primary=is_primary,
                **ml_data,
            )

            if is_primary:
                Resume.objects.filter(job_seeker=job_seeker).exclude(pk=resume.pk).update(is_primary=False)

            public_id = getattr(file_obj.file, '_cloudinary_public_id', None) or getattr(
                file_obj.file,
                'cloudinary_public_id',
                None,
            )
            if public_id:
                resume.cloudinary_public_id = public_id
                resume.save()

            yield self.stream_event(
                'complete',
                payload=ResumeDetailSerializer(resume).data,
            )
        except CloudinaryError:
            logger.exception('Cloudinary storage is unavailable for streamed resume upload.')
            yield self.stream_event(
                'error',
                message='Cloudinary storage is unreachable. Check your internet or DNS connection and retry.',
            )
        except ValueError as error:
            yield self.stream_event('error', message=str(error))
        except Exception:
            logger.exception('Failed to process streamed resume upload.')
            yield self.stream_event(
                'error',
                message='An internal error occurred during processing.',
            )


class ResumeDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def delete(self, request, pk):
        try:
            resume = Resume.objects.get(pk=pk, job_seeker=request.user.jobseekerprofile)
        except Resume.DoesNotExist:
            return Response({"error": "Resume not found!"}, status=status.HTTP_404_NOT_FOUND)

        if resume.file:
            path_parts = urlparse(resume.file.url).path.strip('/').split('/')
            resource_type = (
                path_parts[1]
                if len(path_parts) >= 3 and path_parts[1] in {'image', 'raw'}
                else getattr(resume.file.storage, 'RESOURCE_TYPE', 'raw')
            )
            public_id = resume.cloudinary_public_id or resume.file.name
            try:
                result = cloudinary.uploader.destroy(
                    public_id,
                    invalidate=True,
                    resource_type=resource_type,
                )
            except CloudinaryError:
                logger.exception('Could not delete Cloudinary resume asset %s.', resume.id)
                return Response(
                    {"error": "Cloudinary storage is unreachable. The resume was not deleted; retry when connectivity is restored."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            if result.get('result') not in {'ok', 'not found'}:
                return Response(
                    {"error": "Cloudinary did not confirm resume deletion."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

        was_primary = resume.is_primary
        resume.delete()

        if was_primary:
            next_resume = Resume.objects.filter(job_seeker=request.user.jobseekerprofile).first()
            if next_resume:
                next_resume.is_primary = True
                next_resume.save()

        return Response({"message": "Resume deleted successfully!"}, status=status.HTTP_204_NO_CONTENT)


class ResumeListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]
    serializer_class = ResumeDetailSerializer

    def get_queryset(self):
        return Resume.objects.filter(job_seeker=self.request.user.jobseekerprofile).order_by('-created_at')


class ResumePreviewView(APIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def get(self, request, pk):
        resume = get_object_or_404(
            Resume,
            pk=pk,
            job_seeker=request.user.jobseekerprofile,
        )
        filename = os.path.basename(resume.file.name)
        file_url = resume.file.url
        parsed_url = urlparse(file_url)
        path_parts = parsed_url.path.strip('/').split('/')
        if (
            parsed_url.scheme not in {'http', 'https'}
            or parsed_url.hostname != 'res.cloudinary.com'
            or len(path_parts) < 4
            or path_parts[1] not in {'image', 'raw'}
            or path_parts[2] != 'upload'
        ):
            return Response(
                {"error": "Resume preview source is unavailable."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        file_url = parsed_url._replace(scheme='https').geturl()
        upstream = None
        try:
            upstream = requests.get(file_url, stream=True, timeout=(5, 30))
            upstream.raise_for_status()
        except requests.RequestException:
            if upstream is not None:
                upstream.close()
            logger.exception('Could not retrieve Cloudinary resume preview %s.', resume.id)
            return Response(
                {"error": "Cloudinary file storage could not be reached. Check your internet or DNS connection and retry."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        content_chunks = upstream.iter_content(chunk_size=64 * 1024)
        first_chunks = []
        first_bytes = bytearray()
        while len(first_bytes) < 1024:
            chunk = next(content_chunks, b'')
            if not chunk:
                break
            first_chunks.append(chunk)
            first_bytes.extend(chunk)
        if b'%PDF-' not in first_bytes[:1024]:
            upstream.close()
            return Response(
                {"error": "Only PDF resumes can be previewed."},
                status=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            )

        if not filename.lower().endswith('.pdf'):
            filename = f'{filename or f"resume-{pk}"}.pdf'

        def stream_file():
            try:
                yield from first_chunks
                for chunk in content_chunks:
                    if chunk:
                        yield chunk
            finally:
                upstream.close()

        response = StreamingHttpResponse(stream_file(), content_type='application/pdf')
        response['Content-Disposition'] = content_disposition_header(False, filename)
        response['Cache-Control'] = 'private, no-store'
        response['X-Content-Type-Options'] = 'nosniff'
        return response


class ResumeDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated, IsJobSeeker]
    serializer_class = ResumeDetailSerializer

    def get_queryset(self):
        return Resume.objects.filter(job_seeker=self.request.user.jobseekerprofile)

    def perform_update(self, serializer):
        is_primary = serializer.validated_data.get('is_primary', False)

        if is_primary:
            Resume.objects.filter(job_seeker=self.request.user.jobseekerprofile).update(is_primary=False)

        serializer.save()
