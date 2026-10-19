# Auth (Module d'Authentification Commerçant)

## Objectif
Gestion de l'inscription (onboarding), de la connexion (login) et de l'identification multi-locataire des commerçants sur la plateforme PulseEngine.

## Endpoints

| Méthode | Endpoint | Auth Requise | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Non (Public) | Inscription d'un nouveau commerçant |
| POST | `/api/v1/auth/login` | Non (Public) | Connexion par email ou téléphone |
| GET | `/api/v1/auth/me` | Oui (`X-Pulse-Api-Key`) | Récupérer le profil du commerçant connecté |

## Types / Interfaces

- `RegisterInput` :
  - `name` : Nom de l'établissement
  - `category` : Type de commerce (restaurant, retail, etc.)
  - `phone` : Numéro de téléphone pour règlements Mobile Money
  - `email` : Email optionnel
  - `password` : Mot de passe
  - `activeModules` : Liste des modules souscrits (`payments`, `events`, `stock`, `notifications`)
- `LoginInput` :
  - `identifier` : Email ou numéro de téléphone
  - `password` : Mot de passe

## Méthodes du Service
- `register(input)` : Crée l'entité `Business`, génère une clé API unique (`pk_live_...`) et persiste les identifiants dans `MOCK_BUSINESSES`.
- `login(input)` : Authentifie par email ou numéro de téléphone et retourne la clé API (utilisée comme jeton).
- `getProfile(apiKey)` : Retourne le profil complet du commerçant.

## Flux d'Authentification (Multi-Locataire)

L'inscription produit un `Business` stocké dans le dictionnaire en mémoire `MOCK_BUSINESSES`. La clé d'API générée sert de token (via l'en-tête `X-Pulse-Api-Key`) pour toutes les requêtes subséquentes.

```mermaid
sequenceDiagram
    participant Marchand
    participant API as /api/v1/auth
    participant Store as MOCK_BUSINESSES
    
    Marchand->>API: POST /register (nom, tel, modules)
    API->>Store: Sauvegarde avec apiKey (pk_live_...)
    API-->>Marchand: { business, token }
    
    Marchand->>API: POST /login (identifiant, mot de passe)
    API-->>Marchand: { business, token }
    
    Marchand->>API: GET /me (Header: X-Pulse-Api-Key)
    API->>Store: Résolution du commerce
    API-->>Marchand: Profil & modules actifs
```

## Comptes de Démonstration

Deux comptes de test sont pré-configurés pour les tests immédiats :
- **Chez Brïm Restaurant** (Pack Complet) : `chezbrim@pulse.tg` ou `+22892030229` / `demo123`
- **Boutique Mode Lomé** (Paiement Seul) : `boutique@pulse.tg` ou `+22890000000` / `demo123`

## Fichiers
- [auth.service.ts](./auth.service.ts)
- [auth.controller.ts](./auth.controller.ts)
- [auth.routes.ts](./auth.routes.ts)
