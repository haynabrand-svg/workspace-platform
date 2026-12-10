from rest_framework.routers import DefaultRouter

from .views import BoxViewSet

router = DefaultRouter()
router.register("", BoxViewSet, basename="box")

urlpatterns = router.urls
