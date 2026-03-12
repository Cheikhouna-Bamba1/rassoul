# Présentation de la Démo — ESMT Collaborative Task Manager

Voici une présentation guidée des fonctionnalités clés implémentées pour l'application ESMT.

## Accès Rapide
- **Interface Native (Django)** : [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- **Interface Moderne (React)** : [http://localhost:5173/](http://localhost:5173/)

##  Comptes de Test
Utilisez ces identifiants pour explorer les deux facettes de l'application :

| Rôle | Email | Mot de Passe |
|:--|:--|:--|
| **Professeur (Créateur)** | `prof@esmt.sn` | `passer123` |
| **Étudiant (Membre)** | `student@esmt.sn` | `passer123` |

---

## Aperçu des Fonctionnalités Finales

### 1. Collaboration et Cycle de vie
- **Gestion de l'état du projet** : Le créateur peut définir si un projet est *En attente*, *En cours*, *Terminé* ou *Annulé*.
- **Détection des Droits** : Les boutons d'administration (Ajout tâche/membre) ne s'affichent que pour le créateur du projet.
- **Recherche avancée** : Barres de recherche intelligentes intégrées sur chaque vue.

### 2. Design "Premium" ESMT
L'application a été conçue pour être "Jolie Jolie" et professionnelle :
- **ProgressRing** : Les barres de progression classiques ont été remplacées par des anneaux de maîtrise circulaires.
- **Glassmorphism** : Effets de transparence et de flou sur les cartes et les panels.
- **Sobriété** : Suppression des émojis inutiles pour un rendu académique et haut de gamme.

### 3. Statistiques et Primes
- **Calcul Dynamique** : Les primes (30K ou 100K FCFA) sont calculées automatiquement en fonction du respect des délais (90% ou 100%).
- **Tableau d'Excellence** : Un classement annuel des meilleures performances avec un badge distinctif pour l'utilisateur connecté.

---

## Maintenance et Stabilité
- **Validation Inscription** : Correction de l'erreur IntegrityError. Le système empêche désormais les doublons de noms d'utilisateur avec un message clair.
- **Formulaire Fiable** : Le formulaire de création de projet affiche désormais les erreurs en rouge si des champs obligatoires sont manquants.
- **CORS & Connectivité** : Optimisé pour fonctionner de concert entre le port 8000 (API) et 5173 (React).

