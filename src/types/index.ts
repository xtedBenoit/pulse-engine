export type BusinessModule = 'payments' | 'events' | 'stock' | 'notifications';

export interface Business {
  id: string;
  slug: string;
  name: string;
  category: 'restaurant' | 'hotel' | 'training' | 'retail' | string;
  phone: string;
  email?: string;
  currency: string;
  apiKey: string;
  webhookUrl?: string;
  activeModules: BusinessModule[];
  isActive: boolean;
  createdAt: Date;
}

// Module 1 : PulsePay Types
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
export type PaymentProvider = 'TMONEY' | 'FLOOZ' | 'CARD' | 'CASH';

export interface CreatePaymentInput {
  amount: number;
  currency?: string;
  description: string;
  customer?: {
    name?: string;
    phone?: string;
    email?: string;
  };
  returnUrl?: string;
  cancelUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentSession {
  id: string;
  businessId: string;
  amount: number;
  currency: string;
  description: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  status: PaymentStatus;
  provider?: PaymentProvider;
  providerTxId?: string;
  checkoutUrl: string;
  returnUrl?: string;
  cancelUrl?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  paidAt?: Date;
}

// Module 2 : PulseStock Types
export interface StockItem {
  id: string;
  businessId: string;
  ref: string;
  name: string;
  isAvailable: boolean;
  stockQuantity?: number;
  updatedAt: Date;
}

// Module 3 : PulseEvents Types
export type EventType = 'order' | 'reservation' | 'ticket' | string;
export type EventStatus = 'CREATED' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED';

export interface EventItem {
  resourceId?: string;
  ref?: string;
  name: string;
  quantity: number;
  unitPrice: number;
  option?: string;
}

export interface CreateEventInput {
  eventType?: EventType;
  customer: {
    name: string;
    phone: string;
    address?: string;
  };
  items: EventItem[];
  totalAmount: number;
  paymentSessionId?: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

export interface BusinessEvent {
  id: string;
  businessId: string;
  eventType: EventType;
  status: EventStatus;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  totalAmount: number;
  items: EventItem[];
  paymentSessionId?: string;
  trackingToken: string;
  trackingUrl: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventTransition {
  id: string;
  eventId: string;
  fromStatus?: EventStatus;
  toStatus: EventStatus;
  actor: 'MERCHANT' | 'CUSTOMER' | 'SYSTEM';
  note?: string;
  createdAt: Date;
}
