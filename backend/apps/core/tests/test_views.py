import pytest
from django.urls import reverse
from rest_framework import status
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from apps.core.models import Project, Task

User = get_user_model()


def get_jwt_token(client, email, password):
    """Helper: get JWT access token."""
    response = client.post('/api/auth/token/', {
        'email': email, 'password': password
    }, format='json')
    return response.data.get('access', '')


def auth_client(client, user, password='securepass123'):
    """Helper: authenticate API client with JWT."""
    token = get_jwt_token(client, user.email, password)
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return client


# ─────────────────────────────────────────────────────────
# AUTH TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestAuthAPI:
    def test_register_student(self, api_client):
        data = {
            'username': 'new_student',
            'email': 'student2@esmt.sn',
            'first_name': 'Moussa',
            'last_name': 'Sow',
            'password': 'StrongPass1!',
            'password2': 'StrongPass1!',
            'role': 'etudiant'
        }
        response = api_client.post('/api/auth/register/', data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['email'] == 'student2@esmt.sn'

    def test_register_password_mismatch(self, api_client):
        data = {
            'username': 'bad_user',
            'email': 'bad@esmt.sn',
            'password': 'pass1234',
            'password2': 'different',
            'role': 'etudiant'
        }
        response = api_client.post('/api/auth/register/', data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_login_jwt(self, api_client, professor):
        response = api_client.post('/api/auth/token/', {
            'email': 'diallo@esmt.sn',
            'password': 'securepass123'
        }, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert 'access' in response.data
        assert 'refresh' in response.data

    def test_unauthenticated_request(self, api_client):
        response = api_client.get('/api/projects/')
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


# ─────────────────────────────────────────────────────────
# USER API TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestUserAPI:
    def test_get_own_profile(self, api_client, student):
        auth_client(api_client, student)
        response = api_client.get('/api/users/me/')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['email'] == 'fall@esmt.sn'
        assert response.data['role'] == 'etudiant'

    def test_update_own_profile(self, api_client, student):
        auth_client(api_client, student)
        response = api_client.patch('/api/users/me/', {'first_name': 'Fatou'}, format='json')
        assert response.status_code == status.HTTP_200_OK
        assert response.data['first_name'] == 'Fatou'

    def test_cannot_update_another_user(self, api_client, student, professor):
        auth_client(api_client, student)
        response = api_client.patch(f'/api/users/{professor.id}/',
                                     {'first_name': 'Hacked'}, format='json')
        assert response.status_code in [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND]


# ─────────────────────────────────────────────────────────
# PROJECT API TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestProjectAPI:
    def test_create_project(self, api_client, professor):
        auth_client(api_client, professor)
        data = {'title': 'Nouveau Projet', 'description': 'Test API projet'}
        response = api_client.post('/api/projects/', data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['title'] == 'Nouveau Projet'

    def test_professor_is_auto_creator(self, api_client, professor):
        auth_client(api_client, professor)
        response = api_client.post('/api/projects/',
                                   {'title': 'Projet auto', 'description': ''},
                                   format='json')
        assert response.status_code == status.HTTP_201_CREATED

    def test_list_projects_only_mine(self, api_client, professor, project):
        auth_client(api_client, professor)
        response = api_client.get('/api/projects/')
        assert response.status_code == status.HTTP_200_OK
        assert any(p['id'] == project.id for p in response.data['results'])

    def test_add_member(self, api_client, professor, project, student):
        auth_client(api_client, professor)
        response = api_client.post(
            f'/api/projects/{project.id}/add_member/',
            {'user_id': student.id}, format='json'
        )
        assert response.status_code == status.HTTP_200_OK
        project.refresh_from_db()
        assert student in project.members.all()

    def test_non_creator_cannot_add_member(self, api_client, student, project):
        auth_client(api_client, student)
        response = api_client.post(
            f'/api/projects/{project.id}/add_member/',
            {'user_id': student.id}, format='json'
        )
        assert response.status_code in [status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND]


# ─────────────────────────────────────────────────────────
# TASK API TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestTaskAPI:
    def test_create_task_as_creator(self, api_client, professor, project, student):
        auth_client(api_client, professor)
        data = {
            'title': 'Nouvelle tâche',
            'description': 'Description tâche',
            'deadline': (timezone.now() + timedelta(days=3)).isoformat(),
            'project': project.id,
            'assigned_to': student.id,
            'status': 'a_faire'
        }
        response = api_client.post('/api/tasks/', data, format='json')
        assert response.status_code == status.HTTP_201_CREATED

    def test_student_cannot_assign_to_professor(self, api_client, student, project, professor):
        project.members.add(student)
        auth_client(api_client, student)
        data = {
            'title': 'Tâche interdite',
            'deadline': (timezone.now() + timedelta(days=2)).isoformat(),
            'project': project.id,
            'assigned_to': professor.id,
            'status': 'a_faire'
        }
        response = api_client.post('/api/tasks/', data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_update_task_status(self, api_client, student, task):
        auth_client(api_client, student)
        response = api_client.patch(f'/api/tasks/{task.id}/',
                                    {'status': 'en_cours'}, format='json')
        assert response.status_code == status.HTTP_200_OK
        task.refresh_from_db()
        assert task.status == 'en_cours'

    def test_filter_by_status(self, api_client, professor, task):
        auth_client(api_client, professor)
        response = api_client.get('/api/tasks/?status=a_faire')
        assert response.status_code == status.HTTP_200_OK


# ─────────────────────────────────────────────────────────
# STATISTICS API TESTS
# ─────────────────────────────────────────────────────────

@pytest.mark.django_db
class TestStatisticsAPI:
    def test_quarterly_stats(self, api_client, professor, task):
        auth_client(api_client, professor)
        response = api_client.get('/api/stats/?period=quarterly&year=2025&quarter=T1')
        assert response.status_code == status.HTTP_200_OK
        assert 'total' in response.data

    def test_annual_stats(self, api_client, professor, task):
        auth_client(api_client, professor)
        response = api_client.get(f'/api/stats/?period=annual&year={timezone.now().year}')
        assert response.status_code == status.HTTP_200_OK
        assert 'completion_rate' in response.data

    def test_bonus_endpoint(self, api_client, professor):
        auth_client(api_client, professor)
        response = api_client.get(f'/api/stats/bonuses/?year={timezone.now().year}')
        assert response.status_code == status.HTTP_200_OK
        assert 'bonuses' in response.data
