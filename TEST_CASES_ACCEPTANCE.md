# CAHIER DE RECETTE & TEST CASES D'ACCEPTATION
## PulseEngine — Validation de Fin de Projet

Ce document liste l'ensemble des **cas de test d'acceptation (Acceptance Test Cases)** qui doivent être exécutés et validés pour déclarer le projet SaaS **PulseEngine** conforme, robuste et prêt pour la production.

---

## Matrice de Synthèse des Tests

| Réf. | Domaine / Module | Objectif du Test | Statut Requis |
| :--- | :--- | :--- | :---: |
| **TC-AUTH-01** | Sécurité & Multi-Tenant | Validation des Clés API & Isolation des commerces | 🟢 Obligatoire |
| **TC-PAY-01** | PulsePay (Autonome) | Création d'une session de paiement standalone | 🟢 Obligatoire |
| **TC-PAY-02** | PulsePay (Autonome) | Réconciliation Webhook (T-Money / Flooz / Carte) | 🟢 Obligatoire |
| **TC-STOCK-01** | PulseStock (Autonome) | Vérification de disponibilité en temps réel | 🟢 Obligatoire |
| **TC-STOCK-02** | PulseStock (Autonome) | Déclenchement de rupture de stock en 1 clic | 🟢 Obligatoire |
| **TC-OPS-01** | PulseEvents (Autonome) | Ingestion d'une commande / réservation | 🟢 Obligatoire |
| **TC-OPS-02** | PulseEvents (Autonome) | Machine à états opérationnelle & Traçabilité | 🟢 Obligatoire |
| **TC-NOTIF-01** | PulseNotify (Autonome) | Envoi d'alerte transactionnelle WhatsApp / SMS | 🟢 Obligatoire |
| **TC-COMBI-01** | Synergie Complète | Chaîne complète (Paiement + Événement + Stock) | 🟢 Obligatoire |
| **TC-POC-01** | Intégration Client | Consommation réelle par le site pilote Chez Brïm | 🟢 Obligatoire |

---

## Spécification Détaillée des Cas de Test

### 🔐 TC-AUTH-01 : Validation des Clés API & Isolation des Commerces
* **Objectif :** Garantir qu'aucun commerce ne peut accéder aux données ou aux paiements d'un autre.
* **Procédure :**
  1. Émettre une requête sans en-tête `X-Pulse-Api-Key`.
  2. Émettre une requête avec une clé invalide `pk_live_invalid`.
  3. Émettre une requête avec la clé valide du Commerce A (`pk_live_businessA`).
* **Résultats attendus :**
  * Requête 1 ➔ Rejet avec code HTTP `401 Unauthorized`.
  * Requête 2 ➔ Rejet avec code HTTP `401 Unauthorized`.
  * Requête 3 ➔ Succès HTTP `200/201`, les données retournées sont strictement celles du Commerce A.

---

### 💳 TC-PAY-01 : Service de Paiement Autonome (PulsePay Standalone)
* **Objectif :** Vérifier qu'un site marchand peut encaisser **uniquement** via PulsePay sans avoir de module de restaurant ni de stocks.
* **Scénario :** Un créateur de formation vend un cours à 15 000 FCFA.
* **Requête :**
  ```http
  POST /api/v1/payments/create
  Headers: X-Pulse-Api-Key: pk_live_formateur_123
  Body:
  {
    "amount": 15000,
    "currency": "XOF",
    "description": "Formation Excel Pro",
    "customer": {
      "name": "Ablamvi K.",
      "phone": "+22890000000",
      "email": "ablamvi@example.com"
    },
    "returnUrl": "https://monsite.com/merci",
    "cancelUrl": "https://monsite.com/panier"
  }
  ```
* **Résultats attendus :**
  * Code HTTP `201 Created`.
  * Réponse contenant un `paymentId` unique (`pay_...`) et une `checkoutUrl` sécurisée.
  * Aucune création parasite de commande ou de table de restaurant.

---

### 📲 TC-PAY-02 : Réconciliation Webhook de Paiement Mobile Money
* **Objectif :** Valider la prise en compte automatique d'un paiement T-Money ou Flooz validé par l'opérateur.
* **Procédure :**
  1. Simuler l'appel webhook de l'agrégateur (FedaPay/PayGate) sur `/api/v1/payments/webhook`.
  2. Vérifier la signature cryptographique du webhook pour éviter la fraude.
* **Résultats attendus :**
  * Le statut de la transaction en base passe de `PENDING` à `PAID`.
  * Horodatage précis de la confirmation.
  * Notification webhook sortante envoyée au site du commerçant (`returnUrl` / webhook client).

---

### 📦 TC-STOCK-01 : Vérification de Disponibilité en Direct (PulseStock)
* **Objectif :** Un site externe interroge l'API pour savoir si un produit est en stock avant de laisser le client l'ajouter au panier.
* **Requête :** `GET /api/v1/stock/check?ref=burger_classic`
* **Résultats attendus :**
  * Code HTTP `200 OK`.
  * JSON : `{ "ref": "burger_classic", "isAvailable": true, "remaining": 8 }`.

---

### 🛑 TC-STOCK-02 : Mise en Rupture de Stock en 1 Clic
* **Objectif :** Le gérant désactive un article épuisé depuis son smartphone.
* **Requête :** `PATCH /api/v1/stock/toggle` avec `{ "ref": "burger_classic", "isAvailable": false }`.
* **Résultats attendus :**
  * Toute nouvelle requête `GET /api/v1/stock/check?ref=burger_classic` répond immédiatement `isAvailable: false`.
  * Toute tentative de commande de cet article est automatiquement refusée avec message explicite.

---

### 📋 TC-OPS-01 : Ingestion d'une Commande / Réservation (PulseEvents)
* **Objectif :** Enregistrer une commande complète transmise par une application cliente.
* **Requête :**
  ```http
  POST /api/v1/events
  Body:
  {
    "eventType": "order",
    "customer": { "name": "Koffi M.", "phone": "+22891234567" },
    "items": [{ "name": "Poulet Mayo", "quantity": 1, "price": 2500 }],
    "totalAmount": 2500
  }
  ```
* **Résultats attendus :**
  * Code HTTP `201 Created`.
  * Statut initial défini à `CREATED`.
  * Génération d'une URL de suivi public : `https://pulse.app/track/:trackingToken`.

---

### 🔄 TC-OPS-02 : Machine à États & Audit Trail
* **Objectif :** Suivre le cycle de vie complet de l'événement et auditer chaque action.
* **Procédure :**
  1. Passer le statut à `PREPARING` via le dashboard commerçant.
  2. Passer le statut à `READY`.
  3. Passer le statut à `DELIVERED`.
* **Résultats attendus :**
  * La table `event_transitions` enregistre 3 entrées horodatées avec l'auteur de chaque changement.
  * La page de tracking client reflète l'avancement en direct sans rafraîchissement (WebSockets / SSE).

---

### 💬 TC-NOTIF-01 : Notification Transactionnelle WhatsApp (PulseNotify)
* **Objectif :** Notifier automatiquement le client lors des étapes clés.
* **Déclencheur :** Statut passe à `READY`.
* **Résultats attendus :**
  * Déclenchement de l'API WhatsApp avec message pré-formaté :  
    *« Bonjour Koffi M., votre commande est prête chez Chez Brïm ! »*
  * Accusé d'envoi consigné dans les logs du SaaS.

---

### 🤝 TC-COMBI-01 : Synergie Complète (Paiement + Événement + Stock)
* **Objectif :** Tester la chaîne bout-en-bout pour les commerces utilisant le pack complet.
* **Scénario :**
  1. Client passe commande d'un plat ayant 2 unités restantes.
  2. Client paye en ligne par T-Money via PulsePay.
  3. Le stock passe à 1 unité.
  4. L'événement de commande passe à `PAID` et alerte la cuisine en direct.
* **Résultats attendus :** Toutes les transitions s'exécutent de façon transactionnelle sans incohérence de stock ni de paiement.

---

### 🚀 TC-POC-01 : Intégration Réelle sur le Site Pilote (Chez Brïm)
* **Objectif :** Le site client `chezbrim-resto` consomme le moteur SaaS PulseEngine en conditions réelles.
* **Procédure :**
  1. Remplir un panier sur `chezbrim-resto`.
  2. Valider la commande : elle est transmise à `PulseEngine`.
  3. Le dashboard commerçant de PulseEngine sonne et affiche la commande.
  4. Le restaurateur clique sur *« Accepter »*.
* **Résultats attendus :** Expérience utilisateur fluide, zéro erreur console, validation de la proposition de valeur.
