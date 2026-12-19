from django.urls import include,path
from rest_framework.routers import DefaultRouter
from .views import ApplicationViewSet,OpportunityCurationViewSet,OpportunityViewSet,SavedOpportunityViewSet,StudentDocumentViewSet,StudentProfileView
router=DefaultRouter()
router.register("opportunities",OpportunityViewSet,basename="journey-opportunity")
router.register("curation",OpportunityCurationViewSet,basename="journey-opportunity-curation")
router.register("saved-opportunities",SavedOpportunityViewSet,basename="journey-saved")
router.register("applications",ApplicationViewSet,basename="journey-application")
router.register("documents",StudentDocumentViewSet,basename="journey-document")
urlpatterns=[path("profile/",StudentProfileView.as_view()),path("",include(router.urls))]
