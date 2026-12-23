# Campus Flow

**L’espace numérique personnel des étudiants pour organiser leurs études, leurs notes et leurs fichiers.**

Campus Flow est conçu d’abord pour les étudiants. Le premier MVP est volontairement limité à quatre fonctions : compte et connexion, Boxes, Notes et Fichiers. Les autres modules présents dans le prototype sont des pistes futures et ne constituent pas une promesse de livraison du MVP.

## MVP : périmètre retenu

1. **Compte et connexion** — créer un compte, se connecter et gérer sa session.
2. **Boxes** — créer des espaces personnels pour organiser son travail.
3. **Notes** — créer et gérer des notes, avec rattachement facultatif à une Box.
4. **Fichiers** — téléverser, consulter et supprimer ses propres fichiers.

Les projets, tâches, calendrier, partage, collaboration, notifications, IA, catalogue d’opportunités, portfolio et outils de design sont différés. Leur code peut rester dans le dépôt, mais ils ne doivent pas élargir le MVP ni être présentés comme fonctionnalités garanties.

## Stack et hébergement décidés

- Frontend : Next.js App Router, React et TypeScript.
- Backend : Django 5.2 LTS et Django REST Framework, en monolithe modulaire.
- Base de données : PostgreSQL en environnement hébergé ; SQLite pour le développement local simple.
- Hébergement actuel : Railway (frontend, backend et PostgreSQL).
- API : REST versionnée sous `/api/v1/`, HTTPS en production.

Voir [ADR-0001 – Stack et hébergement](docs/decisions/ADR-0001-campusflow-mvp-stack.md).

## Documentation technique

- [Périmètre MVP et modèle de données](docs/MVP_DATA_MODEL.md)
- [Routes API MVP](docs/MVP_API_ROUTES.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Sécurité et protection des données](docs/SECURITY_AND_DATA_GOVERNANCE.md)
- [Feuille de route datée](docs/ROADMAP.md)
- [Guide de développement](docs/DEVELOPMENT_GUIDE.md)
- [Configuration du prototype](docs/TECHNICAL_PROTOTYPE.md)

## Démarrage local

### Backend

```bash
cd backend
python -m venv .venv
python -m pip install -r requirements.txt
python manage.py check
python manage.py test
python manage.py runserver 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Configurer les variables backend à partir de `backend/.env.example`. Ne jamais committer les secrets réels.

## Sécurité – valeurs de départ

- Mot de passe : 10 caractères minimum, avec les validateurs Django.
- Jeton d’accès : 15 minutes.
- Jeton de renouvellement : 7 jours, rotation activée.
- Limitation : inscription 5 requêtes/heure ; connexion 10 requêtes/minute.
- Fichier : 5 MiB maximum par fichier ; quota initial 25 MiB par compte.

Ces valeurs sont des paramètres techniques initiaux, pas une certification de sécurité.

## Protection des données au Sénégal

Campus Flow doit faire l’objet d’une analyse de conformité à la loi sénégalaise n° 2008-12 du 25 janvier 2008 et à ses textes d’application avant tout lancement public. L’identité du responsable de traitement, les finalités, durées de conservation, sous-traitants, transferts internationaux et formalités applicables auprès de la CDP doivent être confirmés. Voir la [CDP](https://www.cdp.sn/commission/presentation) et les [textes réglementaires](https://www.cdp.sn/legislation/textes-reglementaires). Ce dépôt ne constitue pas un avis juridique.

## État et gouvernance

Le développement courant est sur `prototype/foundation`. Ne pas fusionner vers `main` sans décision explicite de release. Le dépôt s’appelle encore `workspace-platform` pour des raisons de slug GitHub ; le nom du produit et de l’interface est **Campus Flow**.
