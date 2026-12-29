from django.urls import include, path

urlpatterns = [
    path("api/v1/auth/", include("apps.identity.urls")),
    path("api/v1/", include("apps.core.urls")),
    path("api/v1/boxes/", include("apps.boxes.urls")),
    path("api/v1/notes/", include("apps.notes.urls")),
    path("api/v1/pages/", include("apps.pages.urls")),
    path("api/v1/projects/", include("apps.projects.urls")),
    path("api/v1/files/", include("apps.files.urls")),
    path("api/v1/meetings/", include("apps.meetings.urls")),
    path("api/v1/feedback/", include("apps.feedback.urls")),
    path("api/v1/announcements/", include("apps.announcements.urls")),
    path("api/v1/workspaces/", include("apps.workspaces.urls")),
    path("api/v1/", include("apps.ideas.urls")),
    path("api/v1/ai/", include("apps.ai.urls")),
    path("api/v1/journey/", include("apps.journey.urls")),
    path("api/v1/study/", include("apps.study.urls")),
    path("api/v1/designs/", include("apps.workspaces.design_urls")),
]
