# PULSE ENGINE — BUT VISÉ & VISION PRODUIT

> **Statut :** Document Fondateur  
> **Version :** 1.0  
> **Nature du projet :** SaaS B2B Headless & Modulaire pour le Commerce Digital (Afrique & International)  

---

## 1. Le Constat Fondamental

Aujourd'hui en Afrique de l'Ouest (Togo, Bénin, Côte d'Ivoire, Sénégal...), des milliers de commerçants, restaurateurs, artisans, formateurs et prestataires de services veulent vendre et interagir en ligne.

Mais les solutions actuelles souffrent de deux extrêmes bloquants :
1. **Les plateformes tout-en-un rigides (Shopify, Wix, etc.)** :
   * Elles imposent de reconstruire tout le site chez elles.
   * Elles sont mal adaptées aux paiements locaux (T-Money, Flooz) et aux habitudes locales (WhatsApp au cœur des échanges).
   * Elles imposent des forfaits coûteux et des fonctionnalités complexes dont le commerçant n'a pas besoin.
2. **Le bricolage manuel** :
   * Le commerçant gère tout à la main sur WhatsApp : envoyer son numéro de téléphone pour recevoir un T-Money, vérifier manuellement si le virement est arrivé, saisir les commandes sur un cahier, répondre 50 fois par jour si un plat est encore disponible.

---

## 2. Le But Visé : Une Infrastructure Modulaire « À la Carte »

**PulseEngine** est une suite de services logiciels indépendants et ultra-légers.  
**Règle d'or : Le commerçant ne prend que ce dont il a besoin, quand il en a besoin.**

```text
                             PULSE ENGINE
                                  │
         ┌────────────────┬───────┴────────┬────────────────┐
         ▼                ▼                ▼                ▼
     PulsePay        PulseEvents       PulseStock       PulseNotify
 (Paiement seul)    (Opérations &    (Disponibilité &  (WhatsApp & SMS
  T-Money/Flooz/     Cycle de vie)     Stocks live)    transactionnel)
   Cartes/Mobile
```

Chaque service fonctionne de manière **100% autonome** ou **parfaitement interconnecté** :

### Module 1 : `PulsePay` (Paiement en Ligne Autonome)
* **Pour qui ?** Un formateur qui vend un ebook, un créateur de mode, une association, un site WordPress/WooCommerce, une billetterie.
* **Le besoin :** Encaisser par T-Money, Flooz, Carte bancaire sans rien d'autre.
* **Comment ça marche ?**
  * Il insère un bouton ou un lien de paiement PulsePay sur son site.
  * Le client paye via Mobile Money ou Carte.
  * Le commerçant reçoit ses fonds et la notification instantanée.
  * *Aucune obligation d'utiliser la gestion de restaurant ou de stocks.*

### Module 2 : `PulseEvents` (Moteur d'Opérations & Cycle de vie)
* **Pour qui ?** Un restaurant, un pressing, un salon de coiffure, un traiteur.
* **Le besoin :** Suivre le statut d'une commande ou d'une réservation (Reçu ➔ Accepté ➔ En préparation ➔ Prêt ➔ Livré) sur un écran mobile simple avec alertes sonores.
* **Comment ça marche ?**
  * Le site du commerçant pousse l'événement via l'API.
  * L'équipe en cuisine ou en boutique pilote l'avancement en 1 clic.
  * *Fonctionne avec ou sans le module de paiement.*

### Module 3 : `PulseStock` (Disponibilités & Ruptures en Direct)
* **Pour qui ?** N'importe quel commerce où les produits s'épuisent en journée (boulangerie, restaurant, prêt-à-porter).
* **Le besoin :** Désactiver un produit épuisé en 2 secondes depuis son smartphone pour que tous ses sites arrêtent immédiatement de le proposer.
* **Comment ça marche ?**
  * Le site consulte l'API de disponibilité en direct.
  * Si le gérant active le bouton « Rupture », l'article est instantanément grisé partout.

### Module 4 : `PulseNotify` (WhatsApp Transactionnel Automatique)
* **Pour qui ?** Tout commerce voulant rassurer ses clients sans passer sa journée à écrire des messages.
* **Le besoin :** Envoyer un message WhatsApp officiel automatique au client : confirmation de paiement, commande prête, livreur en route.

---

## 3. Les Modèles d'Intégration pour les Commerçants

1. **Pour les non-développeurs (No-Code / Low-Code) :**
   * Générateur de liens de paiement directs (partageables sur WhatsApp, Instagram, TikTok).
   * Widget Drop-in JS (une simple balise `<script>` à coller sur n'importe quel site HTML, WordPress ou Webflow).
2. **Pour les développeurs & agences web :**
   * API REST claire et sécurisée par clés d'API (`pk_live_...`).
   * Webhooks sortants pour réagir aux paiements et changements d'états.
   * SDK JavaScript / TypeScript léger.

---

## 4. Modèle Économique Flexible

* **Modèle Pay-as-you-go (PulsePay seul) :** Micro-commission transparente sur chaque transaction réussie (ex: 2.5%). Aucun abonnement mensuel fixe pour les petits vendeurs.
* **Modèle SaaS Opérations (PulseEvents / PulseStock) :** Abonnement mensuel accessible (ex: 10 000 FCFA/mois) par établissement pour la gestion illimitée des commandes et des stocks.
* **Pack Entreprise Tout-en-Un :** Tarif préférentiel combiné pour les restaurants et commerces structurés.

---

## 5. Critères de Succès du MVP

1. Un développeur ou commerçant externe peut intégrer **uniquement PulsePay** en moins de 10 minutes sur son site et encaisser un vrai paiement.
2. Un restaurateur (comme Chez Brïm) peut intégrer le pack complet et piloter ses commandes en temps réel.
3. Aucune dépendance croisée obligatoire : désactiver un module ne casse aucun autre module.
