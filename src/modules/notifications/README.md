# PulseNotify (Module de Notifications Transactionnelles)

## Objectif
Gestion des notifications transactionnelles (WhatsApp / SMS) pour informer les clients (statuts de commandes, confirmations de paiement, reçus).

> [!WARNING]
> **STATUT ACTUEL : SQUELETTE (STUB)**
> Ce module est actuellement un simulateur de développement (stub). Il logue les notifications dans la console du serveur, sans véritable intégration API externe pour l'instant.

## Endpoints

| Méthode | Endpoint | Auth Requise | Description |
|---|---|---|---|
| POST | `/api/v1/notifications/send` | Oui + `requireModule('notifications')` | Envoyer une notification |

## Types / Interfaces

- `NotificationPayload` :
  - `recipientPhone` : Numéro du destinataire (format international, ex: `+22890123456`)
  - `message` : Contenu textuel de la notification
  - `channel` : Canal de transmission (`WHATSAPP` ou `SMS`)
  - `metadata` : Données additionnelles optionnelles

## Architecture Prévue

```mermaid
flowchart TD
    API["PulseNotify API"] -->|Actuel (Dev)| Console["Console Server Log"]
    API -.->|Phase 1| WA["WhatsApp Cloud API (Meta)"]
    API -.->|Phase 2| SMS["Passerelle SMS (Twilio / AfricasTalking)"]
```

## Roadmap d'Intégration
- **Phase 1 :** Intégration de l'API Meta WhatsApp Business (Cloud API) pour l'envoi de messages de statut aux clients.
- **Phase 2 :** Intégration d'une passerelle SMS en fallback si le numéro client n'a pas WhatsApp actif.
- **Phase 3 :** Déclencheurs automatiques liés aux transitions de statut de PulseEvents (`CREATED` ➔ confirmation client, `READY` ➔ commande prête, etc.).

## Fichiers
- [notification.service.ts](./notification.service.ts)
- [notification.routes.ts](./notification.routes.ts)
