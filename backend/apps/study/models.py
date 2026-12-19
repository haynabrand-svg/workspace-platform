from django.conf import settings
from django.db import models


class Course(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="study_courses")
    name = models.CharField(max_length=120)
    subject = models.CharField(max_length=100, blank=True)
    instructor = models.CharField(max_length=120, blank=True)
    term = models.CharField(max_length=80, blank=True)
    color = models.CharField(max_length=7, default="#e6efe6")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name", "term"]
        constraints = [models.UniqueConstraint(fields=["owner", "name", "term"], name="study_course_owner_name_term_uniq")]

    def __str__(self):
        return self.name


class StudyItem(models.Model):
    ITEM_TYPES = [
        ("assignment", "Assignment"),
        ("exam", "Exam"),
        ("study_session", "Study session"),
        ("class", "Class"),
        ("reading", "Reading"),
        ("deadline", "Deadline"),
        ("other", "Other"),
    ]
    STATUSES = [("todo", "To do"), ("in_progress", "In progress"), ("done", "Done")]
    PRIORITIES = [("low", "Low"), ("normal", "Normal"), ("high", "High")]

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="study_items")
    course = models.ForeignKey(Course, on_delete=models.SET_NULL, null=True, blank=True, related_name="items")
    title = models.CharField(max_length=180)
    item_type = models.CharField(max_length=20, choices=ITEM_TYPES, default="assignment")
    description = models.TextField(blank=True)
    due_date = models.DateField(null=True, blank=True)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    estimated_minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="todo")
    priority = models.CharField(max_length=12, choices=PRIORITIES, default="normal")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["due_date", "scheduled_at", "created_at"]

    def __str__(self):
        return self.title


class WeeklyStudyGoal(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="weekly_study_goals")
    week_start = models.DateField()
    target_minutes = models.PositiveIntegerField(default=300)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-week_start"]
        constraints = [
            models.UniqueConstraint(fields=["owner", "week_start"], name="unique_weekly_study_goal_per_user")
        ]

    def __str__(self):
        return f"{self.owner} — week of {self.week_start}"
