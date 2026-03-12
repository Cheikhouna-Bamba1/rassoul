import pytest
from rest_framework import status
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from apps.core.models import Project, Task

User = get_user_model()

def get_jwt_token(client, email, password):
    response = client.post('/api/auth/token/', {
        'email': email, 'password': password
    }, format='json')
    return response.data.get('access', '')

def auth_client(client, user, password='securepass123'):
    token = get_jwt_token(client, user.email, password)
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return client

@pytest.mark.django_db
class TestStudentFlow:
    def test_student_can_create_project(self, api_client, student):
        auth_client(api_client, student)
        data = {'title': 'Projet Étudiant', 'description': 'Créé par un étudiant'}
        response = api_client.post('/api/projects/', data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['title'] == 'Projet Étudiant'
        assert Project.objects.filter(title='Projet Étudiant', creator=student).exists()

    def test_student_creator_can_add_task(self, api_client, student):
        auth_client(api_client, student)
        project = Project.objects.create(title='Projet S', creator=student)
        project.members.add(student)
        
        data = {
            'title': 'Tâche Étudiant',
            'deadline': (timezone.now() + timedelta(days=1)).isoformat(),
            'project': project.id,
            'status': 'a_faire'
        }
        response = api_client.post('/api/tasks/', data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert Task.objects.filter(title='Tâche Étudiant', project=project).exists()

    def test_student_cannot_assign_to_professor_in_own_project(self, api_client, student, professor):
        auth_client(api_client, student)
        project = Project.objects.create(title='Projet S', creator=student)
        project.members.add(student)
        project.members.add(professor)
        
        data = {
            'title': 'Tâche interdite vers Prof',
            'deadline': (timezone.now() + timedelta(days=1)).isoformat(),
            'project': project.id,
            'assigned_to': professor.id,
            'status': 'a_faire'
        }
        response = api_client.post('/api/tasks/', data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "Les étudiants ne peuvent pas assigner des tâches à des professeurs." in str(response.data)

    def test_student_member_cannot_add_task_to_professor_project(self, api_client, student, project):
        # project is created by professor in fixture
        project.members.add(student)
        auth_client(api_client, student)
        
        data = {
            'title': 'Tâche illégale',
            'deadline': (timezone.now() + timedelta(days=1)).isoformat(),
            'project': project.id,
            'status': 'a_faire'
        }
        response = api_client.post('/api/tasks/', data, format='json')
        # Only creator can add tasks (Rule 4a)
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "Seul le créateur du projet peut ajouter des tâches." in str(response.data)
