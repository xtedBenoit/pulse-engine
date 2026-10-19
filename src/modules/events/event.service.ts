import { Business, BusinessEvent, CreateEventInput, EventStatus, EventTransition } from '../../types/index.js';
import { config } from '../../config/index.js';

const eventStore: Map<string, BusinessEvent> = new Map();
const tokenIndex: Map<string, string> = new Map(); // token -> eventId
const transitionsStore: EventTransition[] = [];

// Démonstration initiale pour Chez Brïm
const initialEvents: BusinessEvent[] = [
  {
    id: 'evt_1001',
    businessId: 'biz_chezbrim',
    eventType: 'order',
    status: 'CREATED',
    customerName: 'Koffi Mensah',
    customerPhone: '+22890123456',
    customerAddress: 'Tokoin Habitat, Lomé',
    totalAmount: 9500,
    items: [
      { name: 'Burger Brïm Signature', quantity: 2, unitPrice: 3500 },
      { name: 'Frites de Patate Douce', quantity: 1, unitPrice: 1500 },
      { name: 'Jus Naturel Ananas-Gingembre', quantity: 1, unitPrice: 1000 },
    ],
    trackingToken: 'trk_demo_koffi_1',
    trackingUrl: 'http://localhost:4000/track/trk_demo_koffi_1',
    metadata: {},
    createdAt: new Date(Date.now() - 1000 * 60 * 12),
    updatedAt: new Date(Date.now() - 1000 * 60 * 12),
  },
  {
    id: 'evt_1002',
    businessId: 'biz_chezbrim',
    eventType: 'order',
    status: 'PREPARING',
    customerName: 'Afiwa Lawson',
    customerPhone: '+22891987654',
    customerAddress: 'Nyékonakpoè, Lomé',
    totalAmount: 14000,
    items: [
      { name: 'Poulet Braisé Entier + Alloco', quantity: 1, unitPrice: 10000 },
      { name: 'Salade Fraîcheur Avocat', quantity: 2, unitPrice: 2000 },
    ],
    trackingToken: 'trk_demo_afiwa_2',
    trackingUrl: 'http://localhost:4000/track/trk_demo_afiwa_2',
    metadata: {},
    createdAt: new Date(Date.now() - 1000 * 60 * 25),
    updatedAt: new Date(Date.now() - 1000 * 60 * 10),
  }
];

initialEvents.forEach(evt => {
  eventStore.set(evt.id, evt);
  tokenIndex.set(evt.trackingToken, evt.id);
  transitionsStore.push({
    id: `tr_${evt.id}_init`,
    eventId: evt.id,
    toStatus: evt.status,
    actor: 'MERCHANT',
    note: 'Commande en cours',
    createdAt: evt.createdAt,
  });
});

export class EventService {
  /**
   * Crée un événement métier (Commande, Réservation, etc.)
   */
  static createEvent(business: Business, input: CreateEventInput): BusinessEvent {
    if (!input.customer?.name || !input.customer?.phone) {
      throw new Error('Les coordonnées du client (nom et téléphone) sont obligatoires.');
    }

    if (!input.items || input.items.length === 0) {
      throw new Error('La commande doit contenir au moins un article.');
    }

    const eventId = `evt_${Date.now().toString().slice(-6)}_${Math.random().toString(36).substring(2, 5)}`;
    const trackingToken = `trk_${Math.random().toString(36).substring(2, 10)}`;
    const trackingUrl = `${config.publicAppUrl}/track/${trackingToken}`;

    const newEvent: BusinessEvent = {
      id: eventId,
      businessId: business.id,
      eventType: input.eventType || 'order',
      status: 'CREATED',
      customerName: input.customer.name,
      customerPhone: input.customer.phone,
      customerAddress: input.customer.address,
      totalAmount: input.totalAmount,
      items: input.items,
      paymentSessionId: input.paymentSessionId,
      trackingToken,
      trackingUrl,
      metadata: input.metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    eventStore.set(eventId, newEvent);
    tokenIndex.set(trackingToken, eventId);

    // Enregistrer la transition initiale
    transitionsStore.push({
      id: `tr_${Date.now()}`,
      eventId,
      toStatus: 'CREATED',
      actor: 'CUSTOMER',
      note: 'Événement initialisé',
      createdAt: new Date(),
    });

    return newEvent;
  }

  static getEvent(eventId: string): BusinessEvent | undefined {
    return eventStore.get(eventId);
  }

  static getEventByTrackingToken(token: string): { event: BusinessEvent; transitions: EventTransition[] } | undefined {
    const eventId = tokenIndex.get(token);
    if (!eventId) return undefined;

    const event = eventStore.get(eventId);
    if (!event) return undefined;

    const transitions = transitionsStore.filter(t => t.eventId === eventId);
    return { event, transitions };
  }

  /**
   * Met à jour le statut (Machine à États)
   */
  static updateStatus(
    eventId: string,
    toStatus: EventStatus,
    actor: 'MERCHANT' | 'CUSTOMER' | 'SYSTEM' = 'MERCHANT',
    note?: string
  ): BusinessEvent {
    const event = eventStore.get(eventId);
    if (!event) {
      throw new Error(`Événement introuvable : ${eventId}`);
    }

    const fromStatus = event.status;
    event.status = toStatus;
    event.updatedAt = new Date();

    transitionsStore.push({
      id: `tr_${Date.now()}`,
      eventId,
      fromStatus,
      toStatus,
      actor,
      note,
      createdAt: new Date(),
    });

    eventStore.set(eventId, event);
    return event;
  }

  static listEvents(businessId: string): BusinessEvent[] {
    const list: BusinessEvent[] = [];
    for (const e of eventStore.values()) {
      if (e.businessId === businessId) {
        list.push(e);
      }
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static getTransitions(eventId: string): EventTransition[] {
    return transitionsStore.filter(t => t.eventId === eventId);
  }
}
