/**
 * PulseEngine Client SDK v1.0.0
 * Intégration modulaire Drop-in pour tout site web ou application
 */
(function (window) {
  'use strict';

  class PulseClient {
    constructor() {
      let scriptHost = '';
      if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
        try {
          const scriptUrl = new URL(document.currentScript.src);
          scriptHost = scriptUrl.origin;
        } catch (e) {}
      }
      this.host = scriptHost || (typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'http://localhost:4000');
      this.apiKey = null;
    }

    init(options = {}) {
      if (options.apiKey) this.apiKey = options.apiKey;
      if (options.host) this.host = options.host;
      console.log('⚡ PulseEngine SDK initialisé pour :', this.apiKey);
    }

    /**
     * Module PulsePay : Déclencher un paiement Mobile Money / Carte
     */
    async pay(options) {
      if (!this.apiKey) {
        throw new Error('PulseEngine: apiKey manquante. Appelez Pulse.init({ apiKey: "..." }) au préalable.');
      }

      const res = await fetch(`${this.host}/api/v1/payments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Pulse-Api-Key': this.apiKey,
        },
        body: JSON.stringify({
          amount: options.amount,
          currency: options.currency || 'XOF',
          description: options.description,
          customer: options.customer,
          returnUrl: options.returnUrl || window.location.href,
          cancelUrl: options.cancelUrl || window.location.href,
        }),
      });

      const json = await res.json();
      if (!json.success) {
        throw new Error(json.error || 'Erreur lors de la création de la session PulsePay.');
      }

      // Si mode popup ou redirection
      if (options.redirect !== false) {
        window.location.href = json.data.checkoutUrl;
      }

      return json.data;
    }

    /**
     * Module PulseStock : Vérifier la disponibilité en direct
     */
    async checkStock(ref) {
      if (!this.apiKey) throw new Error('PulseEngine: apiKey manquante.');

      const res = await fetch(`${this.host}/api/v1/stock/check?ref=${encodeURIComponent(ref)}`, {
        headers: { 'X-Pulse-Api-Key': this.apiKey },
      });
      const json = await res.json();
      return json.data;
    }

    /**
     * Module PulseEvents : Transmettre une commande ou réservation
     */
    async createEvent(eventData) {
      if (!this.apiKey) throw new Error('PulseEngine: apiKey manquante.');

      const res = await fetch(`${this.host}/api/v1/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Pulse-Api-Key': this.apiKey,
        },
        body: JSON.stringify(eventData),
      });

      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Erreur PulseEvents');
      return json.data;
    }
  }

  window.Pulse = new PulseClient();
})(window);
