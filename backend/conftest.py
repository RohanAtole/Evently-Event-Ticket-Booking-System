import pytest


@pytest.fixture(autouse=True)
def test_runtime_overrides(settings):
    """Run automated tests against isolated SQLite with fast password hashing."""
    settings.DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": ":memory:",
        }
    }
    settings.PASSWORD_HASHERS = [
        "django.contrib.auth.hashers.MD5PasswordHasher",
    ]
