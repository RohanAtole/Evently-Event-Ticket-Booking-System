import pytest


@pytest.fixture(autouse=True)
def use_fast_password_hasher(settings):
    """Speed up test execution without weakening production password hashing."""
    settings.PASSWORD_HASHERS = [
        "django.contrib.auth.hashers.MD5PasswordHasher",
    ]
