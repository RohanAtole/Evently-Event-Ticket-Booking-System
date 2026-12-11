import pytest
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
class TestAuthenticationAPI:
    """TDD suite for user registration, JWT login, and current user endpoint."""

    def test_register_user_returns_201_and_jwt_tokens(self, api_client):
        payload = {
            "username": "ananya",
            "email": "ananya@evently.in",
            "password": "StrongPass123!",
            "full_name": "Ananya Deshmukh",
        }
        response = api_client.post("/api/auth/register", payload, format="json")

        assert response.status_code == status.HTTP_201_CREATED
        assert "access" in response.data
        assert "refresh" in response.data
        assert response.data["user"]["username"] == "ananya"
        assert response.data["user"]["email"] == "ananya@evently.in"
        assert response.data["user"]["full_name"] == "Ananya Deshmukh"
        assert response.data["user"]["is_admin"] is False
        assert User.objects.filter(username="ananya").exists()

    def test_register_rejects_duplicate_username(self, api_client):
        User.objects.create_user(
            username="ananya",
            email="existing@evently.in",
            password="StrongPass123!",
        )
        payload = {
            "username": "ananya",
            "email": "new@evently.in",
            "password": "StrongPass123!",
        }
        response = api_client.post("/api/auth/register", payload, format="json")

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "username" in response.data

    def test_register_rejects_duplicate_email(self, api_client):
        User.objects.create_user(
            username="ananya1",
            email="ananya@evently.in",
            password="StrongPass123!",
        )
        payload = {
            "username": "ananya2",
            "email": "ananya@evently.in",
            "password": "StrongPass123!",
        }
        response = api_client.post("/api/auth/register", payload, format="json")

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "email" in response.data

    def test_register_rejects_short_password(self, api_client):
        payload = {
            "username": "shortpass",
            "email": "short@evently.in",
            "password": "123",
        }
        response = api_client.post("/api/auth/register", payload, format="json")

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "password" in response.data

    def test_login_with_username_returns_jwt_tokens(self, api_client):
        User.objects.create_user(
            username="rohan",
            email="rohan@evently.in",
            password="StrongPass123!",
            first_name="Rohan",
            last_name="Kulkarni",
        )
        response = api_client.post(
            "/api/auth/login",
            {"username": "rohan", "password": "StrongPass123!"},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK
        assert "access" in response.data
        assert "refresh" in response.data
        assert response.data["user"]["username"] == "rohan"
        assert response.data["user"]["is_admin"] is False

    def test_login_with_email_returns_jwt_tokens(self, api_client):
        User.objects.create_user(
            username="meera",
            email="meera@evently.in",
            password="StrongPass123!",
        )
        response = api_client.post(
            "/api/auth/login",
            {"email": "meera@evently.in", "password": "StrongPass123!"},
            format="json",
        )

        assert response.status_code == status.HTTP_200_OK
        assert "access" in response.data
        assert response.data["user"]["username"] == "meera"

    def test_login_rejects_invalid_credentials(self, api_client):
        User.objects.create_user(
            username="rohan",
            email="rohan@evently.in",
            password="StrongPass123!",
        )
        response = api_client.post(
            "/api/auth/login",
            {"username": "rohan", "password": "WrongPassword!"},
            format="json",
        )

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_me_endpoint_requires_authentication(self, api_client):
        unauth = api_client.get("/api/auth/me")
        assert unauth.status_code == status.HTTP_401_UNAUTHORIZED

        user = User.objects.create_user(
            username="admin_user",
            email="admin@evently.in",
            password="StrongPass123!",
            is_staff=True,
        )
        login_res = api_client.post(
            "/api/auth/login",
            {"username": "admin_user", "password": "StrongPass123!"},
            format="json",
        )
        token = login_res.data["access"]
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        me_res = api_client.get("/api/auth/me")

        assert me_res.status_code == status.HTTP_200_OK
        assert me_res.data["username"] == "admin_user"
        assert me_res.data["is_admin"] is True
