# PulseEvents (Module d'Événements & Commandes)

## Objectif
Gestion du cycle de vie des commandes et réservations au moyen d'une machine à états finis. Ce module permet le suivi en temps réel par les clients sans authentification.

## Endpoints

| Méthode | Endpoint | Auth Requise | Description |
|---|---|---|---|
| POST | `/api/v1/events` | Oui + `requireModule('events')` | Créer un événement (commande, réservation) |
| GET | `/api/v1/events` | Oui + `requireModule('events')` | Lister les événements du commerce |
| GET | `/api/v1/events/:id` | Oui + `requireModule('events')` | Obtenir un événement avec son historique |
| PATCH | `/api/v1/events/:id/status`| Oui + `requireModule('events')` | Mettre à jour le statut |
| GET | `/api/v1/events/public/track/:token`| Non (Public) | Suivi public pour le client via token |

## Types / Interfaces

- `CreateEventInput` : Données de création de l'événement
- `BusinessEvent` : L'entité événement (commande, réservation)
- `EventStatus` : `CREATED`, `CONFIRMED`, `PREPARING`, `READY`, `DELIVERED`, `CANCELLED`
- `EventTransition` : Historique des changements d'états
- `EventItem` : Élément d'une commande (nom, quantité, prix unitaire)
- `EventType` : Type d'événement (`order`, `reservation`, etc.)

## Machine à États

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> CONFIRMED
    CONFIRMED --> PREPARING
    PREPARING --> READY
    READY --> DELIVERED
    DELIVERED --> [*]
    
    CREATED --> CANCELLED
    CONFIRMED --> CANCELLED
    PREPARING --> CANCELLED
    READY --> CANCELLED
    CANCELLED --> [*]
```

## Méthodes du Service
- `createEvent(business, input)` : Crée l'événement et génère le `trackingToken`
- `getEvent(eventId)` : Récupère un événement
- `getEventByTrackingToken(token)` : Récupère l'événement et ses transitions pour la page de suivi client
- `updateStatus(eventId, toStatus, actor, note)` : Fait avancer la machine à états et enregistre la transition
- `listEvents(businessId)` : Liste tous les événements d'un établissement
- `getTransitions(eventId)` : Récupère l'historique complet des statuts

## Stockage et Indexation
- **eventStore** : `Map<string, BusinessEvent>` — Magasin principal
- **tokenIndex** : `Map<string, string>` — Index token de tracking ➔ ID d'événement
- **transitionsStore** : `EventTransition[]` — Journal immuable des transitions d'états

Chaque événement génère un `trackingToken` et une `trackingUrl` (ex: `/track/:token`) affichés au client final avec mise à jour en temps réel.

## Fichiers
- [event.service.ts](./event.service.ts)
- [event.controller.ts](./event.controller.ts)
- [event.routes.ts](./event.routes.ts)
