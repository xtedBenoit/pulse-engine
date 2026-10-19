-- ====================================================================
-- PULSE ENGINE — Schéma Initial Modulaire (PostgreSQL / Supabase)
-- Architecture Multi-Tenant & Services Découplés
-- ====================================================================

-- 1. Table des Commerces / Entreprises (Multi-Tenant)
CREATE TABLE IF NOT EXISTS businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(64) UNIQUE NOT NULL, -- ex: 'chez-brim', 'formation-pro'
    name VARCHAR(255) NOT NULL,
    category VARCHAR(64) NOT NULL DEFAULT 'retail', -- 'restaurant', 'hotel', 'training', 'retail'
    phone VARCHAR(32) NOT NULL,
    currency VARCHAR(8) NOT NULL DEFAULT 'XOF', -- 'XOF', 'EUR', 'USD'
    api_key VARCHAR(128) UNIQUE NOT NULL,
    webhook_url TEXT,
    active_modules JSONB NOT NULL DEFAULT '["payments", "events", "stock", "notifications"]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Module PulsePay : Transactions de Paiement (Autonome)
CREATE TABLE IF NOT EXISTS payment_sessions (
    id VARCHAR(64) PRIMARY KEY, -- ex: 'pay_12345678'
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(8) NOT NULL DEFAULT 'XOF',
    description TEXT NOT NULL,
    customer_name VARCHAR(255),
    customer_phone VARCHAR(32),
    customer_email VARCHAR(255),
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'PAID', 'FAILED', 'EXPIRED'
    provider VARCHAR(32), -- 'TMONEY', 'FLOOZ', 'CARD', 'CASH'
    provider_tx_id VARCHAR(128),
    checkout_url TEXT,
    return_url TEXT,
    cancel_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    paid_at TIMESTAMP WITH TIME ZONE
);

-- 3. Module PulseStock : Inventaire & Disponibilités en direct (Autonome)
CREATE TABLE IF NOT EXISTS stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    ref VARCHAR(128) NOT NULL, -- Référence article du commerce (ex: 'burger_classic')
    name VARCHAR(255) NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    stock_quantity INT, -- NULL si stock non comptabilisé (rupture manuelle)
    low_stock_threshold INT DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (business_id, ref)
);

-- 4. Module PulseEvents : Événements Opérationnels (Commandes, Résas)
CREATE TABLE IF NOT EXISTS business_events (
    id VARCHAR(64) PRIMARY KEY, -- ex: 'evt_987654'
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    event_type VARCHAR(64) NOT NULL DEFAULT 'order', -- 'order', 'reservation', 'ticket'
    status VARCHAR(32) NOT NULL DEFAULT 'CREATED', -- 'CREATED', 'CONFIRMED', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED'
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(32) NOT NULL,
    customer_address TEXT,
    total_amount NUMERIC(12, 2) NOT NULL,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    payment_session_id VARCHAR(64) REFERENCES payment_sessions(id) ON DELETE SET NULL,
    tracking_token VARCHAR(64) UNIQUE NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Journal d'Audit des Transitions d'États (PulseEvents)
CREATE TABLE IF NOT EXISTS event_transitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id VARCHAR(64) NOT NULL REFERENCES business_events(id) ON DELETE CASCADE,
    from_status VARCHAR(32),
    to_status VARCHAR(32) NOT NULL,
    actor VARCHAR(64) NOT NULL DEFAULT 'SYSTEM', -- 'MERCHANT', 'CUSTOMER', 'SYSTEM'
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Index pour la performance multi-tenant
CREATE INDEX IF NOT EXISTS idx_businesses_api_key ON businesses(api_key);
CREATE INDEX IF NOT EXISTS idx_payments_business ON payment_sessions(business_id);
CREATE INDEX IF NOT EXISTS idx_stock_business_ref ON stock_items(business_id, ref);
CREATE INDEX IF NOT EXISTS idx_events_business ON business_events(business_id);
CREATE INDEX IF NOT EXISTS idx_events_tracking ON business_events(tracking_token);
