from django.contrib.auth import authenticate, get_user_model
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Public representation of a user account."""

    full_name = serializers.SerializerMethodField()
    is_admin = serializers.BooleanField(source="is_staff", read_only=True)
    booking_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "full_name",
            "is_admin",
            "is_active",
            "date_joined",
            "booking_count",
        )

    def get_full_name(self, obj):
        name = f"{obj.first_name} {obj.last_name}".strip()
        return name or obj.username

    def get_booking_count(self, obj):
        return obj.bookings.count() if hasattr(obj, "bookings") else 0


class RegisterSerializer(serializers.Serializer):
    """Validates and creates a new customer account."""

    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")

    def validate_username(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Username cannot be blank.")
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return cleaned

    def validate_email(self, value):
        cleaned = value.strip().lower()
        if User.objects.filter(email__iexact=cleaned).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return cleaned

    def create(self, validated_data):
        full_name = validated_data.pop("full_name", "").strip()
        parts = full_name.split(None, 1) if full_name else []
        first_name = parts[0] if len(parts) > 0 else ""
        last_name = parts[1] if len(parts) > 1 else ""

        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=first_name,
            last_name=last_name,
        )


class LoginSerializer(serializers.Serializer):
    """Authenticates a user by username or email and password."""

    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        username = (attrs.get("username") or "").strip()
        email = (attrs.get("email") or "").strip().lower()
        password = attrs.get("password") or ""

        if not username and not email:
            raise serializers.ValidationError("Provide either username or email to log in.")

        if not username and email:
            matched_user = User.objects.filter(email__iexact=email).first()
            if matched_user:
                username = matched_user.username

        user = authenticate(username=username, password=password)
        if user is None or not user.is_active:
            return {"user": None}

        return {"user": user}


class ProfileUpdateSerializer(serializers.Serializer):
    """Validates profile edits for the logged-in user."""

    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField(required=False)

    def validate_email(self, value):
        cleaned = value.strip().lower()
        user = self.context["user"]
        if User.objects.filter(email__iexact=cleaned).exclude(pk=user.pk).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return cleaned

    def update_user(self, user):
        if "full_name" in self.validated_data:
            full_name = self.validated_data["full_name"].strip()
            parts = full_name.split(None, 1) if full_name else []
            user.first_name = parts[0] if len(parts) > 0 else ""
            user.last_name = parts[1] if len(parts) > 1 else ""
        if "email" in self.validated_data:
            user.email = self.validated_data["email"]
        user.save(update_fields=["first_name", "last_name", "email"])
        return user


class ChangePasswordSerializer(serializers.Serializer):
    """Validates current password and updates to a new password."""

    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=6)
