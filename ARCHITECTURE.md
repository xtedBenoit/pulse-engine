# Architecture de PulseEngine

Ce document décrit l'architecture globale de PulseEngine, une plateforme SaaS modulaire pour les commerçants au Togo (Afrique de l'Ouest).

## Vue d'ensemble de l'Architecture

```mermaid
flowchart TD
    Client["Client (Site web du commerçant)"] -->|SDK pulse.js| API["Express API"]
    
    subgraph "PulseEngine Core"
        API --> Auth["Auth Middleware (X-Pulse-Api-Key)"]
        Auth --> Guards["Module Guards (requireModule)"]
        
        Guards --> Pay["PulsePay"]
        Guards --> Events["PulseEvents"]
        Guards --> Stock["PulseStock"]
        Guards --> Notify["PulseNotify"]
        Guards --> AuthMod["Auth Module"]
    end
    
    Dashboard["Dashboard (public/)"] --> API
    
    Pay -.->|Future| PayGate["PayGate/FedaPay"]
    Notify -.->|Future| WhatsApp["WhatsApp Cloud API"]
```

## Modèle Multi-Locataire (Multi-tenant)
PulseEngine utilise une architecture multi-locataire. Les commerçants (Business) sont stockés dans une base en mémoire (`MOCK_BUSINESSES`), indexés par leur `apiKey`. Chaque requête nécessitant une authentification passe par un middleware qui vérifie l'en-tête `X-Pulse-Api-Key` et valide l'accès aux différents modules via un garde de sécurité (`requireModule`).

## Pipeline des Middlewares
1. Parsing des requêtes (JSON, URL-encoded)
2. Middleware d'authentification (`requireApiKey`) : Vérifie l'identité du commerçant.
3. Gardes des modules (`requireModule('nom_du_module')`) : S'assurent que le commerçant a souscrit au module demandé.
4. Routage spécifique au module.

## Table des Routes

| Méthode | Route | Description | Auth |
|---|---|---|---|
| GET | `/health` | Vérification de l'état de santé du serveur | Public |
| GET | `/api` | Informations sur l'API | Public |
| GET | `/api/v1/merchants` | Liste des commerçants | Public |
| **Auth** | | | |
| POST | `/api/v1/auth/register` | Inscription d'un commerçant | Public |
| POST | `/api/v1/auth/login` | Connexion d'un commerçant | Public |
| GET | `/api/v1/auth/me` | Profil du commerçant | `X-Pulse-Api-Key` |
| **PulsePay** | | | |
| POST | `/api/v1/payments/create` | Créer une session de paiement | `requireModule('payments')` |
| GET | `/api/v1/payments/` | Liste des sessions de paiement | `requireModule('payments')` |
| GET | `/api/v1/payments/:id` | Détails d'une session (privé) | `requireModule('payments')` |
| GET | `/api/v1/payments/public/:id`| Détails d'une session (public) | Public |
| POST | `/api/v1/payments/webhook` | Webhook de paiement | Public |
| **PulseEvents** | | | |
| POST | `/api/v1/events` | Créer un événement | `requireModule('events')` |
| GET | `/api/v1/events` | Liste des événements | `requireModule('events')` |
| GET | `/api/v1/events/:id` | Détails d'un événement | `requireModule('events')` |
| PATCH | `/api/v1/events/:id/status`| Mettre à jour le statut | `requireModule('events')` |
| GET | `/api/v1/events/public/track/:token`| Suivi public d'un événement | Public |
| **PulseStock** | | | |
| GET | `/api/v1/stock/check` | Vérifier la disponibilité | `requireModule('stock')` |
| PATCH | `/api/v1/stock/toggle` | Modifier la disponibilité | `requireModule('stock')` |
| GET | `/api/v1/stock/` | Liste des stocks | `requireModule('stock')` |
| **PulseNotify** | | | |
| POST | `/api/v1/notifications/send`| Envoyer une notification | `requireModule('notifications')` |

### Routes HTML
- `/dashboard`
- `/login`
- `/register`
- `/pricing`
- `/checkout/:id`
- `/track/:token`

## Flux de Données de bout en bout (Paiement)

```mermaid
sequenceDiagram
    participant Client as Site Client
    participant API as Pulse API
    participant Checkout as Page Checkout
    participant Webhook as Passerelle
    
    Client->>API: POST /payments/create (via SDK pulse.js)
    API-->>Client: URL de checkout
    Client->>Checkout: Redirection du client
    Checkout->>API: Webhook (statut PAID)
    API-->>Checkout: ConfirmPayment
```

## Stack Technique
- Node.js
- Express 5
- TypeScript
- Modules NodeNext
- TailwindCSS (via CDN)
