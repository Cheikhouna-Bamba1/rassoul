from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Project, Task, Evaluation


from .forms import CustomUserCreationForm, CustomUserChangeForm

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    form = CustomUserChangeForm
    add_form = CustomUserCreationForm
    list_display = ['email', 'first_name', 'last_name', 'role', 'is_staff']
    list_filter = ['role', 'is_staff', 'is_superuser', 'is_active']
    search_fields = ['email', 'first_name', 'last_name']
    ordering = ['email']

    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Informations personnelles', {'fields': ('first_name', 'last_name', 'avatar', 'bio')}),
        ('Rôles et Hiérarchie', {
            'fields': ('role', 'supervisor', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions'),
        }),
        ('Dates importantes', {'fields': ('last_login', 'date_joined')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password', 'role', 'first_name', 'last_name', 'supervisor'),
        }),
    )


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ['title', 'creator', 'task_count', 'member_count', 'created_at']
    list_filter = ['created_at']
    search_fields = ['title', 'description', 'creator__email']
    filter_horizontal = ['members']

    def task_count(self, obj):
        return obj.tasks.count()
    task_count.short_description = 'Tâches'

    def member_count(self, obj):
        return obj.members.count()
    member_count.short_description = 'Membres'


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['title', 'project', 'assigned_to', 'status', 'deadline', 'is_overdue']
    list_filter = ['status', 'deadline', 'project']
    search_fields = ['title', 'description', 'assigned_to__email']
    # date_hierarchy = 'deadline'  # Désactivé car nécessite le chargement des tables de fuseaux horaires dans MySQL

    def is_overdue(self, obj):
        return obj.is_overdue
    is_overdue.boolean = True
    is_overdue.short_description = 'En retard'


@admin.register(Evaluation)
class EvaluationAdmin(admin.ModelAdmin):
    list_display = ['user', 'period', 'year', 'completion_rate', 'bonus', 'calculated_at']
    list_filter = ['period', 'year']
    search_fields = ['user__email', 'user__first_name', 'user__last_name']
    readonly_fields = ['calculated_at']
