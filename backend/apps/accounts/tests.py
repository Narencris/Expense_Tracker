from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase


class PasswordChangeTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="tester@example.com",
            password="OldPassword123!",
            first_name="Test",
            last_name="User",
        )

    def test_password_change_requires_correct_current_password(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/auth/change-password/",
            {"current_password": "WrongPassword123!", "new_password": "NewPassword123!"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertTrue(self.user.check_password("OldPassword123!"))
