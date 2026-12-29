from rest_framework.routers import DefaultRouter
from .views import FileAssetViewSet, FileFolderViewSet

router = DefaultRouter()
router.register("folders", FileFolderViewSet, basename="file-folder")
router.register("", FileAssetViewSet, basename="file")
urlpatterns = router.urls
