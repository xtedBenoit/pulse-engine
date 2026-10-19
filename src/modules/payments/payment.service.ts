import { Business, CreatePaymentInput, PaymentSession } from '../../types/index.js';
import { config } from '../../config/index.js';

// Stockage in-memory pour l'exécution standalone / démo
const paymentStore: Map<string, PaymentSession> = new Map();

// Démonstration initiale
const initialPayments: PaymentSession[] = [
  {
    id: 'pay_demo_101',
    businessId: 'biz_chezbrim',
    amount: 9500,
    currency: 'XOF',
    description: 'Commande #evt_1001 - Burger Brïm',
    customerName: 'Koffi Mensah',
    customerPhone: '+22890123456',
    status: 'PAID',
    provider: 'TMONEY',
    providerTxId: 'TM_9921448',
    checkoutUrl: 'http://localhost:4000/checkout/pay_demo_101',
    metadata: {},
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
    paidAt: new Date(Date.now() - 1000 * 60 * 28),
  },
  {
    id: 'pay_demo_102',
    businessId: 'biz_boutique_lome',
    amount: 25000,
    currency: 'XOF',
    description: 'Robe Wax Prestige & Foulard',
    customerName: 'Akouvi S.',
    customerPhone: '+22892334455',
    status: 'PAID',
    provider: 'FLOOZ',
    providerTxId: 'FLZ_883192',
    checkoutUrl: 'http://localhost:4000/checkout/pay_demo_102',
    metadata: {},
    createdAt: new Date(Date.now() - 1000 * 60 * 75),
    paidAt: new Date(Date.now() - 1000 * 60 * 74),
  },
  {
    id: 'pay_demo_103',
    businessId: 'biz_boutique_lome',
    amount: 15000,
    currency: 'XOF',
    description: 'Chemise Lin Homme Taille L',
    customerName: 'Edem K.',
    customerPhone: '+22891223344',
    status: 'PENDING',
    checkoutUrl: 'http://localhost:4000/checkout/pay_demo_103',
    metadata: {},
    createdAt: new Date(Date.now() - 1000 * 60 * 5),
  },
];
initialPayments.forEach(p => paymentStore.set(p.id, p));

export class PaymentService {
  /**
   * Crée une session de paiement autonome (PulsePay Standalone)
   * Aucune dépendance avec restaurant ou stock.
   */
  static createSession(business: Business, input: CreatePaymentInput): PaymentSession {
    if (!input.amount || input.amount <= 0) {
      throw new Error('Le montant du paiement doit être supérieur à zéro.');
    }

    if (!input.description) {
      throw new Error('La description du paiement est obligatoire.');
    }

    const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const checkoutUrl = `${config.publicAppUrl}/checkout/${paymentId}`;

    const session: PaymentSession = {
      id: paymentId,
      businessId: business.id,
      amount: input.amount,
      currency: input.currency || business.currency || 'XOF',
      description: input.description,
      customerName: input.customer?.name,
      customerPhone: input.customer?.phone,
      customerEmail: input.customer?.email,
      status: 'PENDING',
      checkoutUrl,
      returnUrl: input.returnUrl,
      cancelUrl: input.cancelUrl,
      metadata: input.metadata || {},
      createdAt: new Date(),
    };

    paymentStore.set(paymentId, session);
    return session;
  }

  static getSession(paymentId: string): PaymentSession | undefined {
    return paymentStore.get(paymentId);
  }

  static listSessions(businessId: string): PaymentSession[] {
    const result: PaymentSession[] = [];
    for (const item of paymentStore.values()) {
      if (item.businessId === businessId) {
        result.push(item);
      }
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static confirmPayment(paymentId: string, provider: 'TMONEY' | 'FLOOZ' | 'CARD' = 'TMONEY', providerTxId?: string): PaymentSession {
    const session = paymentStore.get(paymentId);
    if (!session) {
      throw new Error(`Session de paiement introuvable : ${paymentId}`);
    }

    session.status = 'PAID';
    session.provider = provider;
    session.providerTxId = providerTxId || `tx_${Date.now()}`;
    session.paidAt = new Date();

    paymentStore.set(paymentId, session);
    return session;
  }
}
