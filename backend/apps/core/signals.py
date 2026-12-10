from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.boxes.models import Box
from apps.files.models import FileAsset, FileFolder
from apps.notes.models import Note
from apps.pages.models import Page
from apps.projects.models import Project, Task

from .models import ActivityEvent


def activity_details(instance):
    if isinstance(instance, Box):
        return "box", instance.name, f"/boxes/{instance.pk}"
    if isinstance(instance, Project):
        return "project", instance.name, f"/projects?project={instance.pk}"
    if isinstance(instance, Task):
        return "task", instance.title, f"/projects?project={instance.project_id}&task={instance.pk}"
    if isinstance(instance, Note):
        return "note", instance.title, f"/notes?item={instance.pk}"
    if isinstance(instance, Page):
        return "page", instance.title, f"/pages?item={instance.pk}"
    if isinstance(instance, FileAsset):
        return "file", instance.original_name, f"/files?folder={instance.folder_id or 'root'}&file={instance.pk}"
    if isinstance(instance, FileFolder):
        return "folder", instance.name, f"/files?folder={instance.pk}"
    return None


@receiver(post_save, sender=Box, dispatch_uid="activity_box_saved")
@receiver(post_save, sender=Project, dispatch_uid="activity_project_saved")
@receiver(post_save, sender=Task, dispatch_uid="activity_task_saved")
@receiver(post_save, sender=Note, dispatch_uid="activity_note_saved")
@receiver(post_save, sender=Page, dispatch_uid="activity_page_saved")
@receiver(post_save, sender=FileAsset, dispatch_uid="activity_file_saved")
@receiver(post_save, sender=FileFolder, dispatch_uid="activity_folder_saved")
def record_saved_activity(sender, instance, created, raw=False, **kwargs):
    if raw:
        return
    details = activity_details(instance)
    if not details:
        return
    object_type, title, url = details
    owner = instance.owner if hasattr(instance, "owner_id") else instance.project.owner
    ActivityEvent.objects.create(
        owner=owner,
        event_type="created" if created else "updated",
        object_type=object_type,
        object_id=instance.pk,
        title=title or "Untitled",
        url=url,
    )


@receiver(post_delete, sender=Box, dispatch_uid="activity_box_deleted")
@receiver(post_delete, sender=Project, dispatch_uid="activity_project_deleted")
@receiver(post_delete, sender=Task, dispatch_uid="activity_task_deleted")
@receiver(post_delete, sender=Note, dispatch_uid="activity_note_deleted")
@receiver(post_delete, sender=Page, dispatch_uid="activity_page_deleted")
@receiver(post_delete, sender=FileAsset, dispatch_uid="activity_file_deleted")
@receiver(post_delete, sender=FileFolder, dispatch_uid="activity_folder_deleted")
def record_deleted_activity(sender, instance, **kwargs):
    details = activity_details(instance)
    if not details:
        return
    object_type, title, url = details
    owner = instance.owner if hasattr(instance, "owner_id") else instance.project.owner
    ActivityEvent.objects.create(
        owner=owner,
        event_type="deleted",
        object_type=object_type,
        object_id=instance.pk,
        title=title or "Untitled",
        url=url,
    )
