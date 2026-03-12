from rest_framework import viewsets, generics, status, filters
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.utils import timezone
from datetime import datetime

from .models import Project, Task, Evaluation
from .serializers import (
    UserSerializer, RegisterSerializer, StudentManagementSerializer,
    ProjectSerializer, ProjectListSerializer,
    TaskSerializer, TaskCreateSerializer,
    EvaluationSerializer, MyTokenObtainPairSerializer
)
from .permissions import (
    IsProjectCreator, IsTaskOwnerOrProjectCreator, 
    IsOwnerOrReadOnly, CanManageStudent
)

User = get_user_model()


# ─────────────────────────────────────────────────────────
# AUTH VIEWS
# ─────────────────────────────────────────────────────────

class MyTokenObtainPairView(TokenObtainPairView):
    """Custom view for obtaining tokens using email."""
    serializer_class = MyTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/  → create new user account."""
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            UserSerializer(user, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )


# ─────────────────────────────────────────────────────────
# USER VIEWS
# ─────────────────────────────────────────────────────────

class UserViewSet(viewsets.ModelViewSet):
    """
    CRUD for users. 
    - Users can edit their own profile.
    - Professors can manage student accounts.
    """
    queryset = User.objects.all()
    filter_backends = [filters.SearchFilter]
    search_fields = ['first_name', 'last_name', 'email', 'role']

    def get_permissions(self):
        if self.action in ['list', 'create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), CanManageStudent()]
        return [IsAuthenticated()]

    def get_queryset(self):
        # Relaxed for search: all users can see other users for project assignment
        return User.objects.all()

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            # If the user is a professor managing someone else, use StudentManagementSerializer
            if self.request.user.role == 'professeur':
                # Check if we are not editing ourselves
                obj = self.get_object() if self.detail else None
                if obj and obj != self.request.user:
                    return StudentManagementSerializer
                if self.action == 'create':
                    return StudentManagementSerializer
        return UserSerializer

    @action(detail=False, methods=['get', 'patch'], url_path='me')
    def me(self, request):
        """GET/PATCH /api/users/me/ → own profile."""
        if request.method == 'GET':
            serializer = UserSerializer(request.user, context={'request': request})
            return Response(serializer.data)
        serializer = UserSerializer(
            request.user, data=request.data, partial=True,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


# ─────────────────────────────────────────────────────────
# PROJECT VIEWS
# ─────────────────────────────────────────────────────────

class ProjectViewSet(viewsets.ModelViewSet):
    """CRUD for projects. Filtering by creator and members."""
    permission_classes = [IsAuthenticated, IsProjectCreator]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'title']

    def get_queryset(self):
        user = self.request.user
        # Show projects where user is creator OR member
        return Project.objects.filter(
            Q(creator=user) | Q(members=user)
        ).distinct().prefetch_related('members', 'tasks')

    def get_serializer_class(self):
        if self.action == 'list':
            return ProjectListSerializer
        return ProjectSerializer

    def perform_create(self, serializer):
        project = serializer.save(creator=self.request.user)
        project.members.add(self.request.user)

    @action(detail=True, methods=['post'], url_path='add_member')
    def add_member(self, request, pk=None):
        """POST /api/projects/{id}/members/add/  → add a member."""
        project = self.get_object()
        if project.creator != request.user:
            return Response(
                {'error': 'Seul le créateur peut ajouter des membres.'},
                status=status.HTTP_403_FORBIDDEN
            )
        user_id = request.data.get('user_id')
        try:
            user = User.objects.get(pk=user_id)
            project.members.add(user)
            return Response({'message': f'{user.get_full_name()} ajouté au projet.'})
        except User.DoesNotExist:
            return Response({'error': 'Utilisateur non trouvé.'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['post'], url_path='remove_member')
    def remove_member(self, request, pk=None):
        """POST /api/projects/{id}/members/remove/  → remove a member."""
        project = self.get_object()
        if project.creator != request.user:
            return Response(
                {'error': 'Seul le créateur peut supprimer des membres.'},
                status=status.HTTP_403_FORBIDDEN
            )
        user_id = request.data.get('user_id')
        try:
            user = User.objects.get(pk=user_id)
            if user == project.creator:
                return Response(
                    {'error': 'Le créateur ne peut pas être retiré du projet.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            project.members.remove(user)
            return Response({'message': f'{user.get_full_name()} retiré du projet.'})
        except User.DoesNotExist:
            return Response({'error': 'Utilisateur non trouvé.'}, status=status.HTTP_404_NOT_FOUND)


# ─────────────────────────────────────────────────────────
# TASK VIEWS
# ─────────────────────────────────────────────────────────

class TaskViewSet(viewsets.ModelViewSet):
    """CRUD for tasks. Permission rules enforced."""
    permission_classes = [IsAuthenticated, IsTaskOwnerOrProjectCreator]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'description']
    ordering_fields = ['deadline', 'created_at', 'status']

    def get_queryset(self):
        user = self.request.user
        qs = Task.objects.filter(
            Q(project__creator=user) | Q(project__members=user) | Q(assigned_to=user)
        ).distinct().select_related('project', 'assigned_to')
        # Optional filters
        status_filter = self.request.query_params.get('status')
        project_filter = self.request.query_params.get('project')
        assigned_filter = self.request.query_params.get('assigned_to')
        if status_filter:
            qs = qs.filter(status=status_filter)
        if project_filter:
            qs = qs.filter(project_id=project_filter)
        if assigned_filter:
            qs = qs.filter(assigned_to_id=assigned_filter)
        return qs

    def get_serializer_class(self):
        if self.action == 'create':
            return TaskCreateSerializer
        return TaskSerializer

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx


# ─────────────────────────────────────────────────────────
# STATISTICS VIEWS
# ─────────────────────────────────────────────────────────

class StatisticsView(generics.GenericAPIView):
    """
    GET /api/stats/?period=quarterly&year=2025&quarter=T1
    GET /api/stats/?period=annual&year=2025
    Returns task completion statistics.
    """
    permission_classes = [IsAuthenticated]

    def _get_quarter_range(self, year, quarter):
        ranges = {
            'T1': (datetime(year, 1, 1), datetime(year, 3, 31, 23, 59, 59)),
            'T2': (datetime(year, 4, 1), datetime(year, 6, 30, 23, 59, 59)),
            'T3': (datetime(year, 7, 1), datetime(year, 9, 30, 23, 59, 59)),
            'T4': (datetime(year, 10, 1), datetime(year, 12, 31, 23, 59, 59)),
        }
        return ranges.get(quarter)

    def _build_stats(self, tasks):
        total = tasks.count()
        completed = tasks.filter(status='termine').count()
        on_time = tasks.filter(
            status='termine',
            completed_at__isnull=False
        ).filter(completed_at__lte=timezone.make_aware(
            datetime.max.replace(year=9999)
        ) if False else timezone.now()).count()
        # Simpler on-time count
        on_time = 0
        for t in tasks.filter(status='termine', completed_at__isnull=False):
            if t.completed_at <= t.deadline:
                on_time += 1
        overdue = tasks.filter(
            status__in=['a_faire', 'en_cours'],
            deadline__lt=timezone.now()
        ).count()
        return {
            'total': total,
            'completed': completed,
            'on_time': on_time,
            'overdue': overdue,
            'completion_rate': round((completed / total) * 100, 1) if total else 0,
            'on_time_rate': round((on_time / total) * 100, 1) if total else 0,
        }

    def get(self, request):
        period = request.query_params.get('period', 'quarterly')
        year = int(request.query_params.get('year', timezone.now().year))
        user_id = request.query_params.get('user_id')

        # Base queryset: professors see all tasks, students only their assigned or project tasks
        if request.user.role == 'professeur':
            tasks = Task.objects.all()
        else:
            tasks = Task.objects.filter(
                Q(project__creator=request.user) | Q(project__members=request.user) | Q(assigned_to=request.user)
            ).distinct()

        if user_id:
            # If student is requesting specifically, ensure they only request for themselves
            if request.user.role == 'etudiant' and int(user_id) != request.user.id:
                return Response({'error': 'Permission refusée.'}, status=403)
            tasks = tasks.filter(assigned_to_id=user_id)
        elif request.user.role == 'etudiant':
            # Default to current user if student doesn't specify
            tasks = tasks.filter(assigned_to=request.user)

        if period == 'annual':
            tasks = tasks.filter(deadline__year=year)
            stats = self._build_stats(tasks)
            stats['period'] = 'annual'
            stats['year'] = year
            return Response(stats)

        # Quarterly
        quarter = request.query_params.get('quarter', 'T1')
        date_range = self._get_quarter_range(year, quarter)
        if not date_range:
            return Response({'error': 'Trimestre invalide.'}, status=400)
        start = timezone.make_aware(date_range[0])
        end = timezone.make_aware(date_range[1])
        tasks = tasks.filter(deadline__range=(start, end))
        stats = self._build_stats(tasks)
        stats['period'] = quarter
        stats['year'] = year
        return Response(stats)


class BonusView(generics.GenericAPIView):
    """
    GET /api/stats/bonuses/?year=2025
    Calculate bonuses for all users for a given year.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        year = int(request.query_params.get('year', timezone.now().year))
        results = []

        if request.user.role == 'professeur':
            users = User.objects.all()
        else:
            users = User.objects.filter(id=request.user.id)

        for user in users:
            all_tasks = Task.objects.filter(
                assigned_to=user,
                deadline__year=year
            )
            total = all_tasks.count()
            on_time = sum(1 for t in all_tasks.filter(status='termine', completed_at__isnull=False)
                          if t.completed_at <= t.deadline)
            rate = round((on_time / total) * 100, 1) if total else 0
            bonus = 100000 if rate == 100 else (30000 if rate >= 90 else 0)

            results.append({
                'user_id': user.id,
                'user_name': user.get_full_name() or user.username,
                'role': user.role,
                'total_tasks': total,
                'on_time_tasks': on_time,
                'completion_rate': rate,
                'bonus': bonus,
                'bonus_display': f"{bonus:,} FCFA" if bonus else "Aucune prime",
            })

        # Sort by completion rate descending
        results.sort(key=lambda x: x['completion_rate'], reverse=True)
        return Response({'year': year, 'bonuses': results})
