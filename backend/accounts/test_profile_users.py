import pytest
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


def _auth_client(user):
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.mark.django_db
class TestProfileAndAdminUsersAPI:
    """TDD suite for customer profile updates, password changes, and admin user management."""

    def test_user_can_update_profile_and_change_password(self):
        user = User.objects.create_user(
            username="ananya",
            email="ananya@evently.in",
            password="OldPassword123!",
            first_name="Ananya",
            last_name="Deshmukh",
        )
        client = _auth_client(user)

        patch_res = client.patch(
            "/api/auth/me",
            {"full_name": "Ananya R. Deshmukh", "email": "ananya.new@evently.in"},
            format="json",
        )
        assert patch_res.status_code == status.HTTP_200_OK
        assert patch_res.data["full_name"] == "Ananya R. Deshmukh"
        assert patch_res.data["email"] == "ananya.new@evently.in"

        bad_pw = client.post(
            "/api/auth/change-password",
            {"old_password": "WrongPassword!", "new_password": "NewPassword123!"},
            format="json",
        )
        assert bad_pw.status_code == status.HTTP_400_BAD_REQUEST

        ok_pw = client.post(
            "/api/auth/change-password",
            {"old_password": "OldPassword123!", "new_password": "NewPassword123!"},
            format="json",
        )
        assert ok_pw.status_code == status.HTTP_200_OK

        # Verify login works with new password
        anon = APIClient()
        login_res = anon.post(
            "/api/auth/login",
            {"username": "ananya", "password": "NewPassword123!"},
            format="json",
        )
        assert login_res.status_code == status.HTTP_200_OK

    def test_admin_can_list_and_toggle_user_active_status(self):
        admin = User.objects.create_user(
            username="admin_u",
            email="admin_u@evently.in",
            password="AdminPass123!",
            is_staff=True,
        )
        customer = User.objects.create_user(
            username="cust_u",
            email="cust_u@evently.in",
            password="CustPass123!",
        )

        cust_client = _auth_client(customer)
        assert cust_client.get("/api/auth/users").status_code == status.HTTP_403_FORBIDDEN

        admin_client = _auth_client(admin)
        list_res = admin_client.get("/api/auth/users")
        assert list_res.status_code == status.HTTP_200_OK
        assert len(list_res.data) == 2

        toggle_res = admin_client.post(f"/api/auth/users/{customer.id}/toggle-status")
        assert toggle_res.status_code == status.HTTP_200_OK
        assert toggle_res.data["is_active"] is False

        toggle_back = admin_client.post(f"/api/auth/users/{customer.id}/toggle-status")
        assert toggle_back.status_code == status.HTTP_200_OK
        assert toggle_back.data["is_active"] is True
