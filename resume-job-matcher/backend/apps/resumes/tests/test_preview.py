from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.resumes.models import Resume
from apps.resumes.views import ResumePreviewView


@override_settings(CLOUD_NAME='test-cloud')
class ResumePreviewViewTests(SimpleTestCase):
    def setUp(self):
        self.profile = object()
        self.user = SimpleNamespace(
            is_authenticated=True,
            role='job_seeker',
            jobseekerprofile=self.profile,
        )
        self.factory = APIRequestFactory()

    def make_request(self):
        request = self.factory.get('/api/resumes/resumes/12/preview/')
        force_authenticate(request, user=self.user)
        return request

    def test_preview_route_is_available(self):
        self.assertEqual(
            reverse('resumes:resume-preview', kwargs={'pk': 12}),
            '/api/resumes/resumes/12/preview/',
        )

    @patch('apps.resumes.views.requests.get')
    @patch('apps.resumes.views.get_object_or_404')
    def test_streams_an_owned_pdf_with_inline_headers(self, get_resume, get_file):
        resume = SimpleNamespace(
            file=SimpleNamespace(
                name='resumes/cv',
                url='http://res.cloudinary.com/test-cloud/image/upload/resumes/cv',
            ),
        )
        get_resume.return_value = resume
        upstream = Mock()
        upstream.headers = {'Content-Type': 'application/pdf', 'Content-Length': '9'}
        upstream.iter_content.return_value = iter([b'%PDF-data'])
        get_file.return_value = upstream

        response = ResumePreviewView.as_view()(self.make_request(), pk=12)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/pdf')
        self.assertIn('inline', response['Content-Disposition'])
        self.assertEqual(response['Cache-Control'], 'private, no-store')
        self.assertEqual(b''.join(response.streaming_content), b'%PDF-data')
        get_file.assert_called_once_with(
            'https://res.cloudinary.com/test-cloud/image/upload/resumes/cv',
            stream=True,
            timeout=(5, 30),
        )
        self.assertIn('cv.pdf', response['Content-Disposition'])
        get_resume.assert_called_once_with(
            Resume,
            pk=12,
            job_seeker=self.profile,
        )

    @patch('apps.resumes.views.requests.get')
    @patch('apps.resumes.views.get_object_or_404')
    def test_rejects_non_pdf_files(self, get_resume, get_file):
        get_resume.return_value = SimpleNamespace(
            file=SimpleNamespace(
                name='resumes/cv.docx',
                url='https://res.cloudinary.com/test-cloud/image/upload/resumes/cv.docx',
            ),
        )
        upstream = Mock()
        upstream.iter_content.return_value = iter([b'PK\x03\x04docx file'])
        get_file.return_value = upstream

        response = ResumePreviewView.as_view()(self.make_request(), pk=12)

        self.assertEqual(response.status_code, 415)
        upstream.close.assert_called_once()

    @patch('apps.resumes.views.requests.get')
    @patch('apps.resumes.views.get_object_or_404')
    def test_rejects_non_cloudinary_file_urls(self, get_resume, get_file):
        get_resume.return_value = SimpleNamespace(
            file=SimpleNamespace(
                name='resumes/cv.pdf',
                url='https://example.test/resumes/cv.pdf',
            ),
        )

        response = ResumePreviewView.as_view()(self.make_request(), pk=12)

        self.assertEqual(response.status_code, 502)
        get_file.assert_not_called()
