import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('TC-HEALTH: Le moteur répond sur /health avec tous les modules actifs', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.status, 'healthy');
  assert.equal(json.modules.pulsePay, 'active');
});

test('TC-AUTH-01: Rejet sans clé API (401)', async () => {
  const res = await fetch(`${baseUrl}/api/v1/payments/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: 5000, description: 'Test sans clé' }),
  });
  assert.equal(res.status, 401);
  const json = await res.json();
  assert.equal(json.success, false);
});

test('TC-AUTH-01: Rejet avec clé API invalide (401)', async () => {
  const res = await fetch(`${baseUrl}/api/v1/payments/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': 'pk_live_invalide',
    },
    body: JSON.stringify({ amount: 5000, description: 'Test fausse clé' }),
  });
  assert.equal(res.status, 401);
});

test('TC-PAY-01: Création session PulsePay standalone (Paiement Seul sans restaurant)', async () => {
  const res = await fetch(`${baseUrl}/api/v1/payments/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': 'pk_live_standalone_merchant',
    },
    body: JSON.stringify({
      amount: 15000,
      currency: 'XOF',
      description: 'Achat Robe Pagne',
      customer: { name: 'Afiwa D.', phone: '+22890112233' },
    }),
  });

  assert.equal(res.status, 201);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.ok(json.data.paymentId.startsWith('pay_'));
  assert.equal(json.data.amount, 15000);
  assert.equal(json.data.status, 'PENDING');
});

test('TC-PAY-02: Réconciliation Webhook de paiement T-Money', async () => {
  // 1. Créer le paiement
  const createRes = await fetch(`${baseUrl}/api/v1/payments/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': 'pk_live_standalone_merchant',
    },
    body: JSON.stringify({
      amount: 7500,
      description: 'Paiement T-Money',
    }),
  });
  const { data: { paymentId } } = await createRes.json();

  // 2. Simuler le webhook opérateur
  const webhookRes = await fetch(`${baseUrl}/api/v1/payments/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      paymentId,
      provider: 'TMONEY',
      providerTxId: 'TMONEY_REF_89234',
    }),
  });

  assert.equal(webhookRes.status, 200);
  const webhookJson = await webhookRes.json();
  assert.equal(webhookJson.success, true);
  assert.equal(webhookJson.data.status, 'PAID');
});

test('TC-STOCK-01 & 02: Vérification et mise en rupture de stock en 1 clic', async () => {
  // Vérifier stock initial (disponible)
  const check1 = await fetch(`${baseUrl}/api/v1/stock/check?ref=plat_poulet_braise`, {
    headers: { 'X-Pulse-Api-Key': 'pk_live_chezbrim' },
  });
  assert.equal((await check1.json()).data.isAvailable, true);

  // Mettre en rupture
  const toggle = await fetch(`${baseUrl}/api/v1/stock/toggle`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': 'pk_live_chezbrim',
    },
    body: JSON.stringify({
      ref: 'plat_poulet_braise',
      isAvailable: false,
      name: 'Poulet Braisé',
    }),
  });
  assert.equal((await toggle.json()).success, true);

  // Revérifier stock (désormais en rupture)
  const check2 = await fetch(`${baseUrl}/api/v1/stock/check?ref=plat_poulet_braise`, {
    headers: { 'X-Pulse-Api-Key': 'pk_live_chezbrim' },
  });
  assert.equal((await check2.json()).data.isAvailable, false);
});

test('TC-OPS-01 & 02: Ingestion de commande et transition d\'état (PulseEvents)', async () => {
  // Créer commande
  const orderRes = await fetch(`${baseUrl}/api/v1/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': 'pk_live_chezbrim',
    },
    body: JSON.stringify({
      eventType: 'order',
      customer: { name: 'Michel A.', phone: '+22892112233', address: 'Bè Kpota' },
      items: [{ name: 'Shawarma', quantity: 2, unitPrice: 1500 }],
      totalAmount: 3000,
    }),
  });

  assert.equal(orderRes.status, 201);
  const orderJson = await orderRes.json();
  const eventId = orderJson.data.eventId;
  assert.equal(orderJson.data.status, 'CREATED');

  // Passer en préparation (PREPARING)
  const updateRes = await fetch(`${baseUrl}/api/v1/events/${eventId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': 'pk_live_chezbrim',
    },
    body: JSON.stringify({
      status: 'PREPARING',
      actor: 'MERCHANT',
      note: 'En cuisine',
    }),
  });
  assert.equal(updateRes.status, 200);
  assert.equal((await updateRes.json()).data.status, 'PREPARING');
});

test('TC-AUTH-REG-01: Inscription commerçant & Connexion avec modules à la carte', async () => {
  // Inscription nouveau commerce avec paiement seul
  const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Superette Agoè',
      category: 'retail',
      phone: '+22899887766',
      email: 'agoe@superette.tg',
      activeModules: ['payments'],
    }),
  });

  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.equal(regData.success, true);
  assert.equal(regData.data.business.name, 'Superette Agoè');
  assert.deepEqual(regData.data.business.activeModules, ['payments']);
  const newApiKey = regData.data.token;

  // Connexion
  const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: '+22899887766',
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.equal(loginData.success, true);
  assert.equal(loginData.data.business.apiKey, newApiKey);

  // Vérifier que ce nouveau commerce peut immédiatement créer un paiement autonome
  const payRes = await fetch(`${baseUrl}/api/v1/payments/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Pulse-Api-Key': newApiKey,
    },
    body: JSON.stringify({
      amount: 4500,
      description: 'Panier Épicerie',
    }),
  });
  assert.equal(payRes.status, 201);
});

