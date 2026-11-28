from django.test import SimpleTestCase


class HealthCheckTests(SimpleTestCase):
    def test_health_endpoint_returns_ok(self):
        response = self.client.get("/api/v1/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"status": "ok", "service": "workspace-platform-api"},
        )

    def test_health_endpoint_rejects_post(self):
        response = self.client.post("/api/v1/health/")
        self.assertEqual(response.status_code, 405)
