import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from apps.core.models import Project, Task, Evaluation

User = get_user_model()


# ─────────────────────────────────────────────────────────
# USER MODEL TESTS
# ─────────────────────────────────────────────────────────

class TestUserModel:
    def test_create_professor(self, professor):
        assert professor.role == 'professeur'
        assert professor.is_professor is True
        assert professor.is_student is False
        assert professor.email == 'diallo@esmt.sn'

    def test_create_student(self, student):
        assert student.role == 'etudiant'
        assert student.is_student is True
        assert student.is_professor is False

    def test_user_str(self, professor):
        assert 'Ibrahima Diallo' in str(professor)
        assert 'professeur' in str(professor)

    def test_default_role_is_student(self, db):
        user = User.objects.create_user(
            username='test_default',
            email='default@esmt.sn',
            password='pass1234'
        )
        assert user.role == 'etudiant'


# ─────────────────────────────────────────────────────────
# PROJECT MODEL TESTS
# ─────────────────────────────────────────────────────────

class TestProjectModel:
    def test_project_creation(self, project, professor):
        assert project.title == 'Projet Django Tests'
        assert project.creator == professor
        assert professor in project.members.all()

    def test_project_str(self, project):
        assert str(project) == 'Projet Django Tests'

    def test_project_completion_rate_empty(self, project):
        assert project.get_completion_rate() == 0

    def test_project_completion_rate_with_tasks(self, db, professor):
        p = Project.objects.create(title='Projet Stats', creator=professor)
        p.members.add(professor)
        now = timezone.now()
        # Task completed on time
        t1 = Task.objects.create(
            title='T1', project=p, deadline=now + timedelta(hours=1),
            status='termine', assigned_to=professor
        )
        t1.completed_at = now
        t1.save()
        # Task not done
        Task.objects.create(
            title='T2', project=p, deadline=now + timedelta(days=1),
            status='a_faire', assigned_to=professor
        )
        rate = p.get_completion_rate()
        assert 0 <= rate <= 100


# ─────────────────────────────────────────────────────────
# TASK MODEL TESTS
# ─────────────────────────────────────────────────────────

class TestTaskModel:
    def test_task_creation(self, task, student, project):
        assert task.title == 'Implémenter les tests'
        assert task.assigned_to == student
        assert task.project == project
        assert task.status == 'a_faire'

    def test_task_str(self, task):
        assert 'Implémenter les tests' in str(task)

    def test_task_not_overdue(self, task):
        assert task.is_overdue is False

    def test_task_overdue(self, db, project, student):
        t = Task.objects.create(
            title='Tâche en retard',
            project=project,
            deadline=timezone.now() - timedelta(days=1),
            status='en_cours',
            assigned_to=student
        )
        assert t.is_overdue is True

    def test_task_completed_sets_completed_at(self, task):
        task.status = 'termine'
        task.save()
        task.refresh_from_db()
        assert task.completed_at is not None

    def test_task_reopened_clears_completed_at(self, task):
        task.status = 'termine'
        task.save()
        task.status = 'en_cours'
        task.save()
        task.refresh_from_db()
        assert task.completed_at is None

    def test_task_completed_on_time(self, db, project, student):
        future = timezone.now() + timedelta(hours=2)
        t = Task.objects.create(
            title='Vite fait',
            project=project,
            deadline=future,
            status='termine',
            assigned_to=student
        )
        t.completed_at = timezone.now()
        t.save()
        assert t.is_completed_on_time is True


# ─────────────────────────────────────────────────────────
# EVALUATION MODEL TESTS
# ─────────────────────────────────────────────────────────

class TestEvaluationModel:
    def test_bonus_100_percent(self, student):
        eval = Evaluation(user=student, period='T1', year=2025,
                          total_tasks=10, completed_on_time=10, completion_rate=100)
        eval.calculate_bonus()
        assert eval.bonus == 100000

    def test_bonus_90_percent(self, student):
        eval = Evaluation(user=student, period='T2', year=2025,
                          total_tasks=10, completed_on_time=9, completion_rate=90)
        eval.calculate_bonus()
        assert eval.bonus == 30000

    def test_bonus_below_90_percent(self, student):
        eval = Evaluation(user=student, period='T3', year=2025,
                          total_tasks=10, completed_on_time=7, completion_rate=70)
        eval.calculate_bonus()
        assert eval.bonus == 0

    def test_bonus_exactly_89_percent(self, student):
        eval = Evaluation(user=student, period='T4', year=2025,
                          total_tasks=100, completed_on_time=89, completion_rate=89)
        eval.calculate_bonus()
        assert eval.bonus == 0
