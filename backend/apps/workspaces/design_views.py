import math
import re
from urllib.parse import urlparse

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import DesignDocument, Workspace

FORMATS = {
    "a4-portrait": (794, 1123),
    "a4-landscape": (1123, 794),
    "presentation": (1280, 720),
    "square": (1080, 1080),
    "social-story": (1080, 1920),
    "poster": (900, 1200),
}
ELEMENT_TYPES = {"text", "rect", "circle", "line", "image"}
COLOR_PATTERN = re.compile(r"^(#[0-9a-fA-F]{3,8}|transparent)$")


def serialize(document):
    return {
        "id": document.id, "title": document.title, "workspace": document.workspace_id,
        "workspace_name": document.workspace.name if document.workspace_id else None,
        "format": document.format, "width": document.width, "height": document.height,
        "pages": document.pages, "version": document.version,
        "created_at": document.created_at, "updated_at": document.updated_at,
    }


def validate_pages(pages):
    if not isinstance(pages, list) or not 1 <= len(pages) <= 40:
        return "A design must contain between 1 and 40 pages."
    total = 0
    for page in pages:
        if not isinstance(page, dict) or not isinstance(page.get("id"), str) or len(page["id"]) > 80:
            return "Each page needs a valid identifier."
        if not isinstance(page.get("background", "#ffffff"), str) or not COLOR_PATTERN.fullmatch(page.get("background", "#ffffff")):
            return "Page background must be a valid hexadecimal color."
        elements = page.get("elements", [])
        if not isinstance(elements, list):
            return "Page elements must be a list."
        total += len(elements)
        if len(elements) > 150 or total > 500:
            return "A design is limited to 150 elements per page and 500 elements overall."
        for item in elements:
            if not isinstance(item, dict) or item.get("type") not in ELEMENT_TYPES:
                return "The design contains an unsupported element."
            if not isinstance(item.get("id"), str) or len(item["id"]) > 80:
                return "Each element needs a valid identifier."
            for field in ("x", "y", "width", "height", "rotation", "fontSize"):
                if field in item:
                    value = item[field]
                    if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value) or abs(value) > 5000:
                        return "Element dimensions and positions must be finite, bounded numbers."
            if item.get("width", 10) < 1 or item.get("height", 10) < 1:
                return "Elements must have a positive size."
            if not isinstance(item.get("text", ""), str) or len(item.get("text", "")) > 3000:
                return "Element text is limited to 3,000 characters."
            for color_field in ("color", "background"):
                color = item.get(color_field)
                if color is not None and (not isinstance(color, str) or not COLOR_PATTERN.fullmatch(color)):
                    return "Element colors must be valid hexadecimal colors."
            if item["type"] == "image":
                url = item.get("src", "")
                parsed = urlparse(url) if isinstance(url, str) else None
                library_preview = isinstance(url, str) and re.fullmatch(r"/api/files/[1-9][0-9]*/preview", url)
                external_https = bool(parsed and parsed.scheme == "https" and parsed.netloc and not parsed.username and not parsed.password)
                if not isinstance(url, str) or len(url) > 2000 or not (library_preview or external_https):
                    return "Images must use a secure HTTPS URL or an image from your private Files library."
    return None


class DesignDocumentListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        documents = DesignDocument.objects.filter(Q(owner=request.user, workspace__isnull=True) | Q(workspace__memberships__user=request.user)).select_related("workspace").distinct()
        return Response([serialize(item) for item in documents])

    def post(self, request):
        data = request.data if isinstance(request.data, dict) else {}
        title = data.get("title", "Untitled design")
        fmt = data.get("format", "a4-portrait")
        if not isinstance(title, str) or not title.strip() or len(title.strip()) > 140:
            return Response({"detail": "Design title must be between 1 and 140 characters."}, status=400)
        if fmt not in FORMATS:
            return Response({"detail": "Choose a supported page format."}, status=400)
        workspace = None
        if data.get("workspace") not in (None, ""):
            workspace = get_object_or_404(Workspace, pk=data["workspace"], memberships__user=request.user)
        width, height = FORMATS[fmt]
        pages = data.get("pages", [{"id": "page-1", "background": "#ffffff", "elements": []}])
        error = validate_pages(pages)
        if error:
            return Response({"detail": error}, status=400)
        document = DesignDocument.objects.create(owner=request.user, workspace=workspace, title=title.strip(), format=fmt, width=width, height=height, pages=pages)
        return Response(serialize(document), status=201)


class DesignDocumentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_document(self, request, pk, for_update=False):
        queryset = DesignDocument.objects.filter(Q(owner=request.user, workspace__isnull=True) | Q(workspace__memberships__user=request.user)).distinct()
        if for_update:
            queryset = queryset.select_for_update()
        return get_object_or_404(queryset, pk=pk)

    def get(self, request, pk):
        return Response(serialize(self.get_document(request, pk)))

    @transaction.atomic
    def patch(self, request, pk):
        if not isinstance(request.data, dict):
            return Response({"detail": "Design updates must be sent as a JSON object."}, status=400)
        document = self.get_document(request, pk, for_update=True)
        expected = request.data.get("expected_version")
        if expected is not None and expected != document.version:
            return Response({"detail": "This design was changed by another member. Reload before saving.", "current_version": document.version}, status=status.HTTP_409_CONFLICT)
        data = request.data if isinstance(request.data, dict) else {}
        if "title" in data:
            title = data["title"]
            if not isinstance(title, str) or not title.strip() or len(title.strip()) > 140:
                return Response({"detail": "Design title must be between 1 and 140 characters."}, status=400)
            document.title = title.strip()
        if "format" in data:
            fmt = data["format"]
            if fmt not in FORMATS:
                return Response({"detail": "Choose a supported page format."}, status=400)
            document.format = fmt
            document.width, document.height = FORMATS[fmt]
        if "pages" in data:
            error = validate_pages(data["pages"])
            if error:
                return Response({"detail": error}, status=400)
            document.pages = data["pages"]
        document.version += 1
        document.save()
        return Response(serialize(document))

    def delete(self, request, pk):
        document = self.get_document(request, pk)
        if document.owner_id != request.user.id:
            raise PermissionDenied("Only the design owner can delete this document.")
        document.delete()
        return Response(status=204)
