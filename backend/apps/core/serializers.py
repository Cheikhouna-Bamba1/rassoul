from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.db import transaction
from .models import Project, Task, Evaluation

User = get_user_model()


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Customizes the token serializer to use email instead of username."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields[self.username_field] = serializers.CharField()
        # Ensure 'email' is accepted if sent by frontend
        if 'email' not in self.fields:
            self.fields['email'] = serializers.CharField(write_only=True, required=False)

    def validate(self, attrs):
        # Map 'email' to 'username' if provided by frontend
        if 'email' in attrs and self.username_field not in attrs:
            attrs[self.username_field] = attrs.pop('email')
        return super().validate(attrs)


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user profile (read/update)."""
    full_name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, required=False, min_length=8, allow_blank=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'full_name', 'role', 'avatar', 'avatar_url', 'bio', 'date_joined', 'password'
        ]
        read_only_fields = ['id', 'date_joined', 'full_name', 'avatar_url']
        extra_kwargs = {
            'avatar': {'write_only': False, 'required': False},
        }

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar and request:
            return request.build_absolute_uri(obj.avatar.url)
        return None

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save(update_fields=['password'])
        return instance

class StudentManagementSerializer(serializers.ModelSerializer):
    """Serializer used by professors to manage students."""
    password = serializers.CharField(write_only=True, required=False, min_length=8)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'role', 'avatar', 'bio', 'password'
        ]
        read_only_fields = ['id']

    def validate_role(self, value):
        if value != 'etudiant':
            raise serializers.ValidationError("Vous ne pouvez gérer que des comptes étudiants.")
        return value

    def validate(self, data):
        # Additional validation can be added here
        return data

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop('password', 'Esmttask2026!')  # Default password
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user

    @transaction.atomic
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        if password:
            instance.set_password(password)
        return super().update(instance, validated_data)


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for user registration."""
    password = serializers.CharField(write_only=True, min_length=8)
    password2 = serializers.CharField(write_only=True, label='Confirm password')

    class Meta:
        model = User
        fields = [
            'username', 'email', 'first_name', 'last_name',
            'password', 'password2', 'role'
        ]

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({'password': 'Les mots de passe ne correspondent pas.'})
        return data

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop('password2')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserMinimalSerializer(serializers.ModelSerializer):
    """Compact user info for nested representations."""
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'full_name', 'email', 'role', 'avatar']

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username


class TaskSerializer(serializers.ModelSerializer):
    """Full task serializer with nested user info."""
    assigned_to_detail = UserMinimalSerializer(source='assigned_to', read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)
    is_completed_on_time = serializers.BooleanField(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'deadline', 'status', 'status_display',
            'project', 'assigned_to', 'assigned_to_detail',
            'created_at', 'updated_at', 'completed_at',
            'is_overdue', 'is_completed_on_time'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'completed_at']

    def validate(self, data):
        request = self.context.get('request')
        if not request:
            return data
        assigned_to = data.get('assigned_to', getattr(self.instance, 'assigned_to', None))
        # Students cannot assign tasks to professors
        if (request.user.is_student and assigned_to and assigned_to.is_professor):
            raise serializers.ValidationError(
                {'assigned_to': "Les étudiants ne peuvent pas assigner des tâches à des professeurs."}
            )
        return data


class TaskCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating tasks (no completed_at)."""

    class Meta:
        model = Task
        fields = ['title', 'description', 'deadline', 'status', 'project', 'assigned_to']

    def validate(self, data):
        request = self.context.get('request')
        if not request:
            return data
        assigned_to = data.get('assigned_to')
        if (request.user.is_student and assigned_to and assigned_to.is_professor):
            raise serializers.ValidationError(
                {'assigned_to': "Les étudiants ne peuvent pas assigner des tâches à des professeurs."}
            )
        project = data.get('project')
        if project and project.creator != request.user:
            raise serializers.ValidationError(
                {'project': "Seul le créateur du projet peut ajouter des tâches."}
            )
        return data


class ProjectSerializer(serializers.ModelSerializer):
    """Full project serializer with tasks and member info."""
    creator_detail = UserMinimalSerializer(source='creator', read_only=True)
    members_detail = UserMinimalSerializer(source='members', many=True, read_only=True)
    tasks = TaskSerializer(many=True, read_only=True)
    task_count = serializers.SerializerMethodField()
    completion_rate = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'title', 'description', 'status',
            'creator', 'creator_detail',
            'members', 'members_detail',
            'tasks', 'task_count', 'completion_rate',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'creator', 'created_at', 'updated_at']

    def get_completion_rate(self, obj):
        if obj.status == 'termine':
            return 100
        tasks = obj.tasks.all()
        if not tasks.exists():
            return 0
        done = tasks.filter(status='termine').count()
        return round((done / tasks.count()) * 100, 1)


class ProjectListSerializer(serializers.ModelSerializer):
    """Compact project list without full task details."""
    creator_detail = UserMinimalSerializer(source='creator', read_only=True)
    task_count = serializers.SerializerMethodField()
    completion_rate = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'title', 'description', 'status', 'creator', 'creator_detail',
            'task_count', 'completion_rate', 'member_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'creator', 'created_at', 'updated_at']

    def get_task_count(self, obj):
        return obj.tasks.count()

    def get_member_count(self, obj):
        return obj.members.count()

    def get_completion_rate(self, obj):
        if obj.status == 'termine':
            return 100
        tasks = obj.tasks.all()
        if not tasks.exists():
            return 0
        done = tasks.filter(status='termine').count()
        return round((done / tasks.count()) * 100, 1)


class EvaluationSerializer(serializers.ModelSerializer):
    """Evaluation serializer with bonus details."""
    user_detail = UserMinimalSerializer(source='user', read_only=True)
    period_display = serializers.CharField(source='get_period_display', read_only=True)
    bonus_display = serializers.SerializerMethodField()

    class Meta:
        model = Evaluation
        fields = [
            'id', 'user', 'user_detail', 'period', 'period_display',
            'year', 'total_tasks', 'completed_on_time',
            'completion_rate', 'bonus', 'bonus_display', 'calculated_at'
        ]
        read_only_fields = ['id', 'completion_rate', 'bonus', 'calculated_at']

    def get_bonus_display(self, obj):
        if obj.bonus == 0:
            return "Aucune prime"
        return f"{obj.bonus:,} FCFA"
