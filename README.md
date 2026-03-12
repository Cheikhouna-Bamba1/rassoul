# ESMT Collaborative Task Manager

> Application web de gestion de tâches collaboratives pour l'École Supérieure Multinationale des Télécommunications (ESMT), Dakar.

---

## Présentation

L'application permet aux **Professeurs** et **Étudiants** de l'ESMT de planifier, assigner et suivre des tâches en temps réel, avec un système de statistiques et de primes de performance.

### Architecture Double Interface

| Interface | URL | Technologie |
|:--|:--|:--|
| Interface Native (Objectif 1) | `http://localhost:8000/` | Django Templates + Bootstrap 5 |
| Interface Moderne (Objectif 2) | `http://localhost:5173/` | React + Redux + Tailwind CSS |
| API Docs (Swagger) | `http://localhost:8000/api/docs/` | drf-spectacular (OpenAPI 3) |
| API Docs (Redoc) | `http://localhost:8000/api/redoc/` | Redoc |

Les **deux interfaces partagent la même base de données MySQL** et la même logique métier côté backend.

---

## Prérequis

- **Python** 3.11+
- **Node.js** 18+
- **MySQL** 8.0+
- **pip** & **npm**

---

## Installation et Lancement

### 1. Backend Django

```bash
# Depuis le dossier backend/
cd backend

# Créer l'environnement virtuel
python -m venv venv
venv\Scripts\activate           # Windows
# source venv/bin/activate      # Linux/macOS

# Installer les dépendances
pip install -r requirements.txt

# Configurer les variables d'environnement
# Créer un fichier .env avec :
# SECRET_KEY=votre-cle-secrete
# DB_NAME=esmt_taskmanager
# DB_USER=root
# DB_PASSWORD=votre_mot_de_passe

# Appliquer les migrations
python manage.py migrate

# Créer un superutilisateur (optionnel)
python manage.py createsuperuser

# Lancer le serveur
python manage.py runserver
```

L'interface native Django est accessible sur **http://localhost:8000/**

### 2. Frontend React

```bash
# Depuis le dossier frontend/
cd frontend

npm install
npm run dev
```

L'interface React est accessible sur **http://localhost:5173/**

---

## Fonctionnalités Implémentées

### Objectif 1 — Interface Native (Django Templates)

| Fonctionnalité | Statut |
|:--|:--|
| Inscription avec rôle (Professeur/Étudiant) | OK |
| Connexion / Déconnexion | OK |
| Mise à jour du profil (Nom, Bio, Email, Avatar, Password) | OK |
| Lister les projets (tableau de bord) | OK |
| Créer un projet (Professeurs & Étudiants) | OK |
| Modifier un projet | OK |
| Supprimer un projet | OK |
| Voir les tâches d'un projet (avec filtres par statut) | OK |
| Mettre à jour le statut d'une tâche | OK |

### Objectif 2 — Interface Moderne (React + API)

| Fonctionnalité | Statut |
|:--|:--|
| Authentification JWT | OK |
| Dashboard avec barres de progression animées | OK |
| CRUD Projets (Créer, Modifier, Supprimer) | OK |
| CRUD Tâches (Assignation, Statut, Deadlines) | OK |
| Gestion des membres du projet (Ajout/Retrait) | OK |
| Gestion des Étudiants (vue Professeurs uniquement) | OK |
| Statistiques Trimestrielles & Annuelles | OK |
| Calcul des Primes (30K à 90%, 100K à 100%) | OK |
| Recherche avancée (Projets & Tâches) | OK |
| Exportation Calendrier (.ics) | OK (Bonus) |
| Filtres multi-critères avancés | OK (Bonus) |

### Règles Métier

- **Tous les utilisateurs** peuvent créer des projets.
- Seul le **créateur** d'un projet peut ajouter des tâches, modifier ou supprimer le projet.
- Les **Étudiants** ne peuvent pas assigner une tâche à un Professeur.
- Les Étudiants voient uniquement leurs propres statistiques de prime.
- Les Professeurs voient les statistiques globales de tous les étudiants.

---

## Modèles de Données

```
User
├── id, email (unique), username
├── first_name, last_name
├── role: [etudiant | professeur]
├── avatar, bio
└── supervisor → User (ForeignKey)

Project
├── id, title, description
├── creator → User
├── members → [User] (ManyToMany)
├── status: [en_attente | en_cours | termine | annule]
└── created_at, updated_at

Task
├── id, title, description
├── project → Project
├── assigned_to → User
├── status: [a_faire | en_cours | termine]
├── deadline
└── completed_at
```

---

## Routes API (Objectif 2)

| Méthode | Endpoint | Description |
|:--|:--|:--|
| `POST` | `/api/auth/token/` | Obtenir un token JWT |
| `POST` | `/api/auth/token/refresh/` | Rafraîchir le token |
| `POST` | `/api/auth/register/` | Créer un compte |
| `GET/PATCH` | `/api/users/me/` | Profil courant |
| `GET` | `/api/users/` | Liste des utilisateurs |
| `GET/POST` | `/api/projects/` | Projets |
| `PATCH/DELETE` | `/api/projects/{id}/` | Modifier/Supprimer un projet |
| `POST` | `/api/projects/{id}/add_member/` | Ajouter un membre |
| `GET/POST` | `/api/tasks/` | Tâches |
| `PATCH/DELETE` | `/api/tasks/{id}/` | Modifier/Supprimer une tâche |
| `GET` | `/api/stats/` | Statistiques (trimestriel/annuel) |
| `GET` | `/api/stats/bonuses/` | Évaluation des primes |

---

## Tests

```bash
# Depuis le dossier backend/
cd backend

# Installer pytest-django si pas déjà fait
pip install pytest-django

# Lancer tous les tests
pytest

# Avec couverture
pytest --tb=short -v
```

Les tests couvrent :
- **`test_views.py`** : API REST (Auth, Projets, Tâches, Statistiques)
- **`test_models.py`** : Modèles de données
- **`test_template_views.py`** : Vues Django Templates (Objectif 1)

---

## Structure du Projet

```
rassoul/
├── backend/
│   ├── apps/core/
│   │   ├── models.py           # User, Project, Task, Evaluation
│   │   ├── views.py            # API REST ViewSets
│   │   ├── template_views.py   # Vues Django Templates (Objectif 1)
│   │   ├── serializers.py      # DRF Serializers
│   │   ├── permissions.py      # Gestion des droits d'accès
│   │   ├── urls.py             # Routes API
│   │   └── tests/              # Tests unitaires
│   ├── templates/              # Templates HTML Bootstrap 5
│   │   ├── base.html
│   │   ├── home.html
│   │   ├── profile.html
│   │   ├── project_list.html
│   │   ├── project_detail.html
│   │   ├── project_form.html
│   │   └── registration/
│   │       ├── login.html
│   │       └── signup.html
│   └── esmt_backend/
│       ├── settings.py
│       └── urls.py             # Routage complet (Templates + API)
└── frontend/
    └── src/
        ├── pages/              # React Pages
        ├── store/              # Redux Slices
        └── components/         # Composants React
```

---

## Technologies Utilisées

**Backend :** Django 4.x, Django REST Framework, Simple JWT, Django Allauth, MySQL  
**Frontend :** React 18, Redux Toolkit, React Router v6, Tailwind CSS, Axios  
**Tests :** pytest-django  
**Authentification :** JWT (API) + Sessions Django (Templates natifs)
