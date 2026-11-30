from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.accounts.models import JobSeekerProfile


class JobSeekerProfileViewTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email='profile@example.com',
            password='test-password-123',
        )
        self.profile = JobSeekerProfile.objects.create(
            user=self.user,
            full_name='Taylor Example',
            years_experience=3,
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.url = reverse('profile')

    def test_get_returns_the_authenticated_job_seekers_profile(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], self.profile.id)
        self.assertEqual(response.data['full_name'], 'Taylor Example')

    def test_patch_updates_the_authenticated_job_seekers_profile(self):
        response = self.client.patch(
            self.url,
            {'headline': 'Product designer', 'bio': 'Designs useful products.'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.profile.refresh_from_db()
        self.assertEqual(self.profile.headline, 'Product designer')
        self.assertEqual(self.profile.bio, 'Designs useful products.')
