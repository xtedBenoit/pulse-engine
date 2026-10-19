# PulsePay (Module de Paiements)

## Objectif
Gestion autonome des sessions de paiement avec intégration de T-Money, Flooz et cartes bancaires. Ce module est 100% découplé et utilisable seul.

## Endpoints

| Méthode | Endpoint | Auth Requise | Description |
|---|---|---|---|
| POST | `/api/v1/payments/create` | Oui + `requireModule('payments')` | Créer une session de paiement |
| GET | `/api/v1/payments/` | Oui + `requireModule('payments')` | Lister les sessions |
| GET | `/api/v1/payments/:id` | Oui | Détails privés d'une session |
| GET | `/api/v1/payments/public/:id`| Non (Public) | Détails publics d'une session (page de checkout) |
| POST | `/api/v1/payments/webhook` | Non (Public) | Webhook pour les passerelles de paiement |

## Types / Interfaces

- `CreatePaymentInput` : Données d'entrée pour créer un paiement
- `PaymentSession` : Entité d'une session de paiement
- `PaymentStatus` : `PENDING`, `PAID`, `FAILED`, `EXPIRED`
- `PaymentProvider` : `TMONEY`, `FLOOZ`, `CARD`, `CASH`

## Méthodes du Service
- `createSession(business, input)` : Crée une nouvelle session de paiement
- `getSession(paymentId)` : Récupère une session par son ID
- `listSessions(businessId)` : Liste toutes les sessions d'un commerçant
- `confirmPayment(paymentId, provider, providerTxId)` : Valide le paiement après webhook

## Stockage
Les données sont actuellement stockées en mémoire : `Map<string, PaymentSession>`

## Flux d'un Paiement

```mermaid
sequenceDiagram
    participant Marchand
    participant API
    participant Client
    participant Passerelle
    
    Marchand->>API: createSession (POST /api/v1/payments/create)
    API-->>Marchand: URL de checkout
    Marchand->>Client: Envoi de l'URL (WhatsApp/SMS)
    Client->>API: Ouvre la page de checkout (/checkout/:id)
    Client->>API: Sélectionne le moyen (T-Money/Flooz/Carte)
    Passerelle->>API: Webhook de confirmation (POST /api/v1/payments/webhook)
    API->>API: confirmPayment()
    API-->>Client: Statut mis à jour (PAID)
```

## Fichiers
- [payment.service.ts](./payment.service.ts)
- [payment.controller.ts](./payment.controller.ts)
- [payment.routes.ts](./payment.routes.ts)
