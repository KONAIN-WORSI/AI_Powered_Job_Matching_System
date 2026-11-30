import json
from types import SimpleNamespace
from unittest.mock import Mock, patch

from cloudinary.exceptions import Error as CloudinaryError
from django.test import SimpleTestCase

from apps.resumes.views import ResumeUploadProgressView


class ResumeUploadProgressViewTests(SimpleTestCase):
    @patch('apps.resumes.views.ResumeDetailSerializer')
    @patch('apps.resumes.views.Resume.objects.create')
    @patch('apps.resumes.views.process_resume_file_steps')
    def test_streams_real_processing_stages_and_completion(
        self,
        process_file,
        create_resume,
        serialize_resume,
    ):
        def processing_steps():
            yield 'extract_text'
            yield 'identify_skills'
            yield 'build_match_profile'
            return {
                'raw_text': 'Resume text',
                'extracted_skills': ['python'],
                'embeddings': [0.0] * 384,
                'embedding_version': 'all-MiniLM-L6-v2',
            }

        process_file.return_value = processing_steps()
        create_resume.return_value = object()
        serialize_resume.return_value.data = {'id': 5, 'title': 'Resume'}
        uploaded_file = SimpleNamespace(
            name='resume.pdf',
            file=SimpleNamespace(),
            seek=Mock(),
        )

        events = ResumeUploadProgressView().stream_upload(
            uploaded_file,
            False,
            object(),
        )
        parsed_events = [
            json.loads(event.removeprefix('data: ').strip())
            for event in events
        ]

        self.assertEqual(
            [event.get('stage') for event in parsed_events if event['type'] == 'stage'],
            ['extract_text', 'identify_skills', 'build_match_profile', 'save_resume'],
        )
        self.assertEqual(parsed_events[-1], {'type': 'complete', 'payload': {'id': 5, 'title': 'Resume'}})
        uploaded_file.seek.assert_called_once_with(0)

    @patch('apps.resumes.views.Resume.objects.create', side_effect=CloudinaryError('offline'))
    @patch('apps.resumes.views.process_resume_file_steps')
    def test_sends_a_clear_error_when_cloudinary_upload_fails(self, process_file, create_resume):
        def processing_steps():
            yield 'extract_text'
            yield 'identify_skills'
            yield 'build_match_profile'
            return {'raw_text': 'Resume text'}

        process_file.return_value = processing_steps()
        uploaded_file = SimpleNamespace(
            name='resume.pdf',
            file=SimpleNamespace(),
            seek=Mock(),
        )

        events = ResumeUploadProgressView().stream_upload(
            uploaded_file,
            True,
            object(),
        )
        parsed_events = [
            json.loads(event.removeprefix('data: ').strip())
            for event in events
        ]

        self.assertEqual(parsed_events[-1]['type'], 'error')
        self.assertIn('Cloudinary storage is unreachable', parsed_events[-1]['message'])
        create_resume.assert_called_once()
