from types import SimpleNamespace
from unittest.mock import Mock, patch

from cloudinary.exceptions import Error as CloudinaryError
from django.test import SimpleTestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.resumes.models import Resume
from apps.resumes.views import ResumeDeleteView


class ResumeDeleteViewTests(SimpleTestCase):
    def setUp(self):
        self.profile = object()
        self.user = SimpleNamespace(
            is_authenticated=True,
            role='job_seeker',
            jobseekerprofile=self.profile,
        )
        self.request_factory = APIRequestFactory()

    def make_request(self):
        request = self.request_factory.delete('/api/resumes/resumes/12/delete/')
        force_authenticate(request, user=self.user)
        return request

    def make_resume(self):
        return SimpleNamespace(
            id=12,
            file=SimpleNamespace(
                name='resumes/cv',
                url='http://res.cloudinary.com/test-cloud/image/upload/v1/resumes/cv',
                storage=SimpleNamespace(RESOURCE_TYPE='image'),
            ),
            cloudinary_public_id='',
            is_primary=False,
            delete=Mock(),
        )

    @patch('apps.resumes.views.cloudinary.uploader.destroy')
    @patch('apps.resumes.views.Resume.objects.get')
    def test_deletes_using_the_stored_public_id_and_resource_type(self, get_resume, destroy):
        resume = self.make_resume()
        get_resume.return_value = resume
        destroy.return_value = {'result': 'ok'}

        response = ResumeDeleteView.as_view()(self.make_request(), pk=12)

        self.assertEqual(response.status_code, 204)
        destroy.assert_called_once_with(
            'resumes/cv',
            invalidate=True,
            resource_type='image',
        )
        resume.delete.assert_called_once_with()

    @patch('apps.resumes.views.cloudinary.uploader.destroy', side_effect=CloudinaryError('offline'))
    @patch('apps.resumes.views.Resume.objects.get')
    def test_keeps_the_database_record_when_cloudinary_is_unavailable(self, get_resume, destroy):
        resume = self.make_resume()
        get_resume.return_value = resume

        response = ResumeDeleteView.as_view()(self.make_request(), pk=12)

        self.assertEqual(response.status_code, 502)
        self.assertIn('Cloudinary storage is unreachable', response.data['error'])
        resume.delete.assert_not_called()
        destroy.assert_called_once()
