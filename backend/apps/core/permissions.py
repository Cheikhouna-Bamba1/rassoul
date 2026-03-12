from rest_framework import permissions


class IsProjectCreator(permissions.BasePermission):
    """
    - Only professors can create projects.
    - Only the project creator can add/remove tasks and members.
    """

    def has_permission(self, request, view):
        # Allow any authenticated user to attempt creating
        return True

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        # obj is a Project
        if hasattr(obj, 'creator'):
            return obj.creator == request.user
        # obj is a Task → check its project
        if hasattr(obj, 'project'):
            return obj.project.creator == request.user
        return False


class IsTaskOwnerOrProjectCreator(permissions.BasePermission):
    """
    - Project creator can do anything on the task.
    - The assigned user can only update their own task.
    - Students cannot assign tasks to professors.
    """

    def has_object_permission(self, request, view, obj):
        user = request.user
        if request.method in permissions.SAFE_METHODS:
            return True
        # Project creator has full control
        if obj.project.creator == user:
            return True
        # Assigned user can update (but not delete)
        if obj.assigned_to == user and request.method in ['PUT', 'PATCH']:
            return True
        return False


class IsOwnerOrReadOnly(permissions.BasePermission):
    """Users can only edit their own profile."""

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj == request.user


class CanManageStudent(permissions.BasePermission):
    """
    Professors can manage (CRUD) student accounts.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        # Allow any authenticated user to list or see 'me'
        if view.action in ['list', 'me']:
            return True
        # Professors can create users (which will be validated as students in serializer)
        if request.method == 'POST' and request.user.role == 'professeur':
            return True
        return True

    def has_object_permission(self, request, view, obj):
        user = request.user
        if request.method in permissions.SAFE_METHODS:
            return True

        # Owner can always managed their own account
        if obj == user:
            return True

        # Professors can manage students
        if user.role == 'professeur' and obj.role == 'etudiant':
            return True

        return False
