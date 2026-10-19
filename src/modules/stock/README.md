# PulseStock (Module de Disponibilité & Stocks)

## Objectif
Gestion de la disponibilité des produits en temps réel avec mécanisme de rupture d'articles (indisponibilité immédiate).

## Endpoints

| Méthode | Endpoint | Auth Requise | Description |
|---|---|---|---|
| GET | `/api/v1/stock/check` | Oui + `requireModule('stock')` | Vérifier la disponibilité (paramètre `?ref=xxx`) |
| PATCH | `/api/v1/stock/toggle` | Oui + `requireModule('stock')` | Activer / Désactiver la disponibilité d'un article |
| GET | `/api/v1/stock/` | Oui + `requireModule('stock')` | Lister tous les articles configurés |

## Types / Interfaces

- `StockItem` : Entité de stock comprenant :
  - `id` : Identifiant unique
  - `businessId` : Identifiant du commerce propriétaire
  - `ref` : Référence article (slug ou code produit)
  - `name` : Nom lisible du produit
  - `isAvailable` : Booléen de disponibilité
  - `stockQuantity` : Quantité restante optionnelle
  - `updatedAt` : Date de dernière modification

## Méthodes du Service
- `check(businessId, ref)` : Retourne l'état de disponibilité (`{ ref, isAvailable, remaining }`)
- `toggle(businessId, ref, isAvailable, name)` : Bascule la disponibilité d'un article
- `list(businessId)` : Liste tous les articles de l'établissement

## Stockage par Clé Composite
Les articles sont indexés dans une `Map<string, StockItem>` en utilisant une clé composite au format :
```
businessId:ref
```
Exemple : `biz_chezbrim:burger-signature`. Cela garantit une séparation étanche des stocks entre établissements.

## Flux de Fonctionnement

```mermaid
flowchart LR
    Marchand["Marchand (Dashboard)"] -->|PATCH /toggle| API["PulseStock API"]
    API --> Store["Stock Store (Map)"]
    Client["Client / Site Marchand"] -->|GET /check?ref=xyz| API
    API -->|Disponibilité instantanée| Client
```

## Fichiers
- [stock.service.ts](./stock.service.ts)
- [stock.controller.ts](./stock.controller.ts)
- [stock.routes.ts](./stock.routes.ts)
