from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class RegistrationApiTests(APITestCase):
    def register(self, username, email):
        return self.client.post(
            "/api/v1/auth/register/",
            {
                "username": username,
                "email": email,
                "password": "A-strong-password-2026!",
                "terms_accepted": True,
            },
            format="json",
        )

    def test_register_creates_user_with_hashed_password(self):
        response = self.register("khadija", "khadija@example.com")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="khadija")
        self.assertTrue(user.check_password("A-strong-password-2026!"))
        self.assertNotEqual(user.password, "A-strong-password-2026!")
        from apps.core.models import UserPreference
        consent = UserPreference.objects.get(owner=user, key="legal-consent")
        self.assertEqual(consent.value["source"], "registration")
        self.assertTrue(consent.value["accepted_at"])
        self.assertEqual(consent.value["terms_version"], "2026-12-22")

    def test_registration_requires_explicit_terms_and_privacy_consent(self):
        response = self.client.post(
            "/api/v1/auth/register/",
            {"username": "no-consent", "email": "no-consent@example.com", "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(username="no-consent").exists())

    def test_login_returns_short_lived_tokens(self):
        User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post("/api/v1/auth/token/", {"username": "member", "password": "A-strong-password-2026!"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_duplicate_email_uses_generic_registration_error(self):
        User.objects.create_user(username="first", email="same@example.com", password="A-strong-password-2026!")
        response = self.register("second", "SAME@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"non_field_errors": ["Impossible de créer ce compte avec ces informations. Vérifie les champs ou essaie de te connecter."]})

    def test_duplicate_username_uses_same_generic_registration_error(self):
        User.objects.create_user(username="taken", email="first@example.com", password="A-strong-password-2026!")
        response = self.register("taken", "second@example.com")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"non_field_errors": ["Impossible de créer ce compte avec ces informations. Vérifie les champs ou essaie de te connecter."]})


class PasswordResetApiTests(APITestCase):
    request_url = "/api/v1/auth/password-reset/"
    confirm_url = "/api/v1/auth/password-reset/confirm/"
    generic_response = {"detail": "Si un compte correspond à cette adresse, un lien de réinitialisation sera envoyé."}

    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", DEFAULT_FROM_EMAIL="CampusFlow <no-reply@example.com>", FRONTEND_URL="https://campusflow.example.com")
    def test_request_sends_link_for_existing_account(self):
        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post(self.request_url, {"email": user.email}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, self.generic_response)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/reset-password?uid=", mail.outbox[0].body)
        self.assertIn("&token=", mail.outbox[0].body)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", DEFAULT_FROM_EMAIL="CampusFlow <no-reply@example.com>", FRONTEND_URL="https://campusflow.example.com")
    def test_unknown_email_gets_same_response_without_email(self):
        response = self.client.post(self.request_url, {"email": "unknown@example.com"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, self.generic_response)
        self.assertEqual(len(mail.outbox), 0)

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", DEFAULT_FROM_EMAIL="CampusFlow <no-reply@example.com>", FRONTEND_URL="https://campusflow.example.com")
    def test_valid_token_changes_password_and_cannot_be_reused(self):
        import re
        from urllib.parse import parse_qs, urlparse

        from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
        from rest_framework_simplejwt.tokens import RefreshToken

        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        existing_refresh = RefreshToken.for_user(user)
        self.client.post(self.request_url, {"email": user.email}, format="json")
        link = re.search(r"https://campusflow\.example\.com/reset-password\?[^\s]+", mail.outbox[0].body)
        self.assertIsNotNone(link)
        query = parse_qs(urlparse(link.group(0)).query)
        payload = {"uid": query["uid"][0], "token": query["token"][0], "new_password": "Another-strong-password-2026!"}
        response = self.client.post(self.confirm_url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user.refresh_from_db()
        self.assertTrue(user.check_password(payload["new_password"]))
        outstanding = OutstandingToken.objects.get(jti=existing_refresh["jti"])
        self.assertTrue(BlacklistedToken.objects.filter(token=outstanding).exists())
        refresh_response = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": str(existing_refresh)},
            format="json",
        )
        self.assertEqual(refresh_response.status_code, status.HTTP_401_UNAUTHORIZED)
        replay = self.client.post(self.confirm_url, payload, format="json")
        self.assertEqual(replay.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_object_confirmation_payload_is_rejected(self):
        response = self.client.post(self.confirm_url, ["unexpected", "payload"], format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data, {"detail": "Ce lien de réinitialisation est invalide ou a expiré."})

    def test_invalid_token_is_rejected(self):
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post(self.confirm_url, {"uid": urlsafe_base64_encode(force_bytes(user.pk)), "token": "invalid-token", "new_password": "Another-strong-password-2026!"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_weak_password_is_rejected(self):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode

        user = User.objects.create_user(username="member", email="member@example.com", password="A-strong-password-2026!")
        response = self.client.post(self.confirm_url, {"uid": urlsafe_base64_encode(force_bytes(user.pk)), "token": default_token_generator.make_token(user), "new_password": "123"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class AuthenticationThrottleTests(APITestCase):
    @override_settings(REST_FRAMEWORK={"DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"], "DEFAULT_THROTTLE_RATES": {"auth_register": "5/hour"}})
    def test_registration_is_rate_limited(self):
        cache.clear()
        payload = {"username": "rate-limited", "email": "rate-limited@example.com", "password": "A-strong-password-2026!"}
        responses = [self.client.post("/api/v1/auth/register/", payload, format="json") for _ in range(6)]
        self.assertEqual(responses[-1].status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        cache.clear()

    @override_settings(REST_FRAMEWORK={"DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.ScopedRateThrottle"], "DEFAULT_THROTTLE_RATES": {"auth_login": "10/minute"}})
    def test_login_is_rate_limited(self):
        cache.clear()
        self.addCleanup(cache.clear)
        payload = {"username": "unknown", "password": "not-the-password"}
        responses = [self.client.post("/api/v1/auth/token/", payload, format="json") for _ in range(11)]
        self.assertEqual(responses[-1].status_code, status.HTTP_429_TOO_MANY_REQUESTS)

class SessionTokenLifecycleTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="session-member",
            email="session-member@example.com",
            password="A-strong-password-2026!",
        )

    def test_refresh_rotates_token_and_blacklists_previous_refresh(self):
        from rest_framework_simplejwt.tokens import RefreshToken

        login = self.client.post(
            "/api/v1/auth/token/",
            {"username": self.user.username, "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        original_refresh = login.data["refresh"]

        refreshed = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": original_refresh},
            format="json",
        )
        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertIn("access", refreshed.data)
        self.assertIn("refresh", refreshed.data)
        self.assertNotEqual(refreshed.data["refresh"], original_refresh)

        replay = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": original_refresh},
            format="json",
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

        next_refresh = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refreshed.data["refresh"]},
            format="json",
        )
        self.assertEqual(next_refresh.status_code, status.HTTP_200_OK)

    def test_explicit_blacklist_revokes_refresh_token(self):
        from rest_framework_simplejwt.tokens import RefreshToken

        refresh = str(RefreshToken.for_user(self.user))
        blacklist = self.client.post(
            "/api/v1/auth/token/blacklist/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(blacklist.status_code, status.HTTP_200_OK)

        replay = self.client.post(
            "/api/v1/auth/token/refresh/",
            {"refresh": refresh},
            format="json",
        )
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_inactive_account_cannot_log_in(self):
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])

        response = self.client.post(
            "/api/v1/auth/token/",
            {"username": self.user.username, "password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)



class AccountDataExportTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="export-owner",
            email="export-owner@example.com",
            password="A-strong-password-2026!",
        )
        self.other = User.objects.create_user(
            username="export-other",
            email="export-other@example.com",
            password="A-strong-password-2026!",
        )
        self.client.force_authenticate(self.user)

    def test_export_requires_recent_password_confirmation(self):
        response = self.client.post("/api/v1/auth/export/", {"password": "wrong-password"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["detail"], "Le mot de passe est incorrect. Aucune donnée n'a été exportée.")

    def test_export_contains_owned_records_and_file_bytes_but_not_other_users_data(self):
        import json
        import zipfile
        from io import BytesIO

        from apps.boxes.models import Box
        from apps.files.models import FileAsset
        from apps.notes.models import Note
        from apps.ai.models import ProviderCredential
        from apps.core.models import UserPreference

        UserPreference.objects.create(owner=self.user, key="legal-consent", value={"terms_version": "v1", "privacy_version": "v1", "accepted_at": "2026-12-25", "source": "registration", "private_secret": "do-not-export"})
        own_box = Box.objects.create(owner=self.user, name="My private box")
        foreign_box = Box.objects.create(owner=self.other, name="Other private box")
        Note.objects.create(owner=self.user, box=own_box, title="My export note", content="My own content")
        Note.objects.create(owner=self.other, box=foreign_box, title="Other person's note", content="Do not export")
        FileAsset.objects.create(
            owner=self.user, original_name="../../my-file.txt", content_type="text/plain",
            size=11, data=b"hello world",
        )
        ProviderCredential.objects.create(
            user=self.user, provider="openai", encrypted_api_key="encrypted-secret-value",
            key_hint="12345678",
        )

        response = self.client.post(
            "/api/v1/auth/export/",
            {"password": "A-strong-password-2026!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response["Content-Type"], "application/zip")
        self.assertEqual(response["Cache-Control"], "no-store, private")

        with zipfile.ZipFile(BytesIO(response.content)) as archive:
            payload = json.loads(archive.read("account-data.json"))
            self.assertEqual(payload["account"]["email"], self.user.email)
            notes = payload["records"]["notes"]
            self.assertEqual([note["title"] for note in notes], ["My export note"])
            self.assertNotIn("Other person's note", str(payload))
            self.assertNotIn("encrypted-secret-value", str(payload))
            self.assertNotIn("12345678", str(payload))
            self.assertNotIn("do-not-export", str(payload))
            self.assertEqual(len(payload["files"]), 1)
            archive_path = payload["files"][0]["archive_path"]
            self.assertTrue(archive_path.startswith("files/"))
            self.assertNotIn("../", archive_path)
            self.assertEqual(archive.read(archive_path), b"hello world")

    def test_export_rejects_unauthenticated_request(self):
        from rest_framework.test import APIClient

        unauthenticated_client = APIClient()
        response = unauthenticated_client.post("/api/v1/auth/export/", {"password": "anything"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class AccountClosureImpactTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="closure-owner",
            email="closure-owner@example.com",
            password="A-strong-password-2026!",
        )
        self.other = User.objects.create_user(
            username="closure-other",
            email="closure-other@example.com",
            password="A-strong-password-2026!",
        )
        self.client.force_authenticate(self.user)

    def test_preview_counts_shared_content_and_protected_relations_without_mutation(self):
        from datetime import timedelta

        from django.utils import timezone
        from apps.boxes.models import Box
        from apps.feedback.models import FeedbackReply, FeedbackSubmission
        from apps.notes.models import Note
        from apps.announcements.models import ReleaseAnnouncement
        from apps.workspaces.models import Workspace, WorkspaceInvitation, WorkspaceMembership

        workspace = Workspace.objects.create(name="Team workspace", created_by=self.user)
        WorkspaceMembership.objects.create(
            workspace=workspace, user=self.user, role=WorkspaceMembership.OWNER,
        )
        box = Box.objects.create(owner=self.user, workspace=workspace, name="Shared Box")
        shared_note = Note.objects.create(owner=self.user, box=box, title="Shared note")
        personal_note = Note.objects.create(owner=self.user, title="Personal note")
        invitation = WorkspaceInvitation.objects.create(
            workspace=workspace,
            created_by=self.user,
            token_digest="a" * 64,
            expires_at=timezone.now() + timedelta(days=1),
        )
        submission = FeedbackSubmission.objects.create(
            owner=self.other, category="suggestion", title="A suggestion", message="Feedback",
        )
        reply = FeedbackReply.objects.create(
            submission=submission, sender=self.user, message="Staff response",
        )
        announcement = ReleaseAnnouncement.objects.create(
            subject="Internal draft", message="Draft only", created_by=self.user,
        )

        response = self.client.get("/api/v1/auth/closure/impact/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["closure_available"])
        self.assertEqual(response.data["status"], "preview_only")
        self.assertEqual(response.data["personal_record_counts"]["notes"], 1)
        self.assertEqual(response.data["shared_content_counts"]["shared_boxes_owned"], 1)
        self.assertEqual(response.data["shared_content_counts"]["shared_notes_authored"], 1)
        self.assertEqual(response.data["protected_relationship_counts"]["workspaces_created"], 1)
        self.assertEqual(response.data["protected_relationship_counts"]["invitations_created"], 1)
        self.assertEqual(response.data["protected_relationship_counts"]["feedback_replies_authored"], 1)
        self.assertEqual(response.data["protected_relationship_counts"]["release_announcements_created"], 1)
        self.assertEqual(response.data["protected_relationship_total"], 4)
        self.assertTrue(Workspace.objects.filter(pk=workspace.pk).exists())
        self.assertTrue(WorkspaceInvitation.objects.filter(pk=invitation.pk).exists())
        self.assertTrue(Note.objects.filter(pk=shared_note.pk).exists())
        self.assertTrue(Note.objects.filter(pk=personal_note.pk).exists())
        self.assertTrue(FeedbackReply.objects.filter(pk=reply.pk).exists())
        self.assertTrue(ReleaseAnnouncement.objects.filter(pk=announcement.pk).exists())

    def test_preview_rejects_unauthenticated_request(self):
        from rest_framework.test import APIClient

        response = APIClient().get("/api/v1/auth/closure/impact/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
