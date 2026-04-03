-- ================================================================
-- SUPABASE MASTER SCHEMA FOR VIEW N VIBE CAFÉ
-- ================================================================
-- Complete database schema with RLS policies
-- Run this in Supabase SQL Editor (will reset everything)
-- 
-- Last Updated: 2026-01-22
-- Version: 4.0 (Merged schema + RLS fix)
-- ================================================================

-- ================================================================
-- STEP 1: DROP ALL EXISTING TABLES (Clean Slate)
-- ================================================================
DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS rating_counts CASCADE;
DROP TABLE IF EXISTS contact_messages CASCADE;
DROP TABLE IF EXISTS coupons CASCADE;
DROP TABLE IF EXISTS addresses CASCADE;
DROP TABLE IF EXISTS counters CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS restaurant_settings CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS reservations CASCADE;
DROP TABLE IF EXISTS menu CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- ================================================================
-- STEP 2: ADMIN EMAILS CONFIGURATION
-- ================================================================
-- These emails have full admin access across all tables:
-- - team.celvix@gmail.com
-- - viewnvibecafe@gmail.com

-- ================================================================
-- STEP 3: CREATE ALL TABLES
-- ================================================================

-- ------------------------------------------------
-- TABLE: menu
-- Purpose: Store menu items and categories
-- ------------------------------------------------
CREATE TABLE menu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    items JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: orders
-- Purpose: Store customer orders (delivery/takeaway)
-- ------------------------------------------------
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id TEXT NOT NULL UNIQUE,
    customer JSONB NOT NULL,
    items TEXT NOT NULL,
    cart JSONB DEFAULT '[]'::jsonb,
    total NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'Accept Order',
    type TEXT NOT NULL DEFAULT 'Delivery',
    address TEXT,
    location JSONB,
    seen BOOLEAN DEFAULT false,
    show_notification TEXT DEFAULT 'new',
    applied_coupon JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: reservations
-- Purpose: Store table booking reservations
-- ------------------------------------------------
CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    purpose TEXT,
    date DATE NOT NULL,
    time TIME NOT NULL,
    guests INTEGER NOT NULL DEFAULT 2,
    status TEXT NOT NULL DEFAULT 'Pending',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: users
-- Purpose: Store user profiles and saved addresses
-- ------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE,
    name TEXT,
    display_name TEXT,
    phone TEXT,
    addresses JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: addresses (Legacy/Backup)
-- Purpose: Kept for backwards compatibility
-- ------------------------------------------------
CREATE TABLE addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'Home',
    name TEXT,
    address TEXT NOT NULL,
    phone TEXT,
    location JSONB,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: counters
-- Purpose: Track order ID counters per day
-- ------------------------------------------------
CREATE TABLE counters (
    id TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: settings
-- Purpose: Store application settings (key-value)
-- ------------------------------------------------
CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: restaurant_settings
-- Purpose: Store restaurant contact and business info
-- ------------------------------------------------
CREATE TABLE restaurant_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name TEXT,
    locality TEXT,
    phone TEXT,
    whatsapp TEXT,
    email TEXT,
    address TEXT,
    google_maps_link TEXT,
    google_review_link TEXT,
    free_delivery_threshold INTEGER DEFAULT 399,
    social_links JSONB DEFAULT '{}'::jsonb,
    working_hours JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: coupons
-- Purpose: Store discount coupons and promotions
-- ------------------------------------------------
CREATE TABLE coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(10, 2) NOT NULL,
    min_order_value NUMERIC(10, 2) DEFAULT 0,
    max_discount NUMERIC(10, 2),
    max_uses INTEGER,
    used_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_until DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: contact_messages
-- Purpose: Store contact form submissions
-- ------------------------------------------------
CREATE TABLE contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unread',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: feedback
-- Purpose: Store customer feedback (1-3 star ratings)
-- ------------------------------------------------
CREATE TABLE feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    message TEXT,
    customer_info JSONB,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------
-- TABLE: rating_counts
-- Purpose: Track 4-5 star Google redirect counts
-- ------------------------------------------------
CREATE TABLE rating_counts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    star INTEGER NOT NULL UNIQUE CHECK (star >= 1 AND star <= 5),
    count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================================
-- STEP 4: CREATE INDEXES FOR PERFORMANCE
-- ================================================================

-- Orders indexes
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_customer_uid ON orders((customer->>'uid'));
CREATE INDEX idx_orders_order_id ON orders(order_id);
CREATE INDEX idx_orders_seen ON orders(seen) WHERE seen = false;
CREATE INDEX idx_orders_show_notification ON orders(show_notification);

-- Reservations indexes
CREATE INDEX idx_reservations_date ON reservations(date DESC);
CREATE INDEX idx_reservations_status ON reservations(status);

-- Users indexes
CREATE INDEX idx_users_email ON users(email);

-- Addresses indexes
CREATE INDEX idx_addresses_user_id ON addresses(user_id);

-- Coupons indexes
CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_is_active ON coupons(is_active) WHERE is_active = true;

-- Contact Messages indexes
CREATE INDEX idx_contact_messages_created_at ON contact_messages(created_at DESC);
CREATE INDEX idx_contact_messages_status ON contact_messages(status);

-- Feedback indexes
CREATE INDEX idx_feedback_created_at ON feedback(created_at DESC);
CREATE INDEX idx_feedback_rating ON feedback(rating);
CREATE INDEX idx_feedback_status ON feedback(status);

-- ================================================================
-- STEP 5: ENABLE ROW LEVEL SECURITY (RLS)
-- ================================================================

ALTER TABLE menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE rating_counts ENABLE ROW LEVEL SECURITY;

-- ================================================================
-- STEP 6: DROP EXISTING POLICIES (Clean Slate)
-- ================================================================
DO $$ 
DECLARE 
    tbl text; 
BEGIN 
    FOR tbl IN 
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' 
    LOOP 
        EXECUTE format('DROP POLICY IF EXISTS "Allow public read" ON %I', tbl); 
        EXECUTE format('DROP POLICY IF EXISTS "Allow public insert" ON %I', tbl); 
        EXECUTE format('DROP POLICY IF EXISTS "Allow admin full access" ON %I', tbl); 
    END LOOP; 
END $$;

-- ================================================================
-- STEP 7: CREATE RLS POLICIES
-- ================================================================

-- ------------------------------------------------
-- MENU POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public read" ON menu FOR SELECT TO public USING (true);
CREATE POLICY "Allow admin full access" ON menu FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- COUPONS POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public read" ON coupons FOR SELECT TO public USING (true);
CREATE POLICY "Allow admin full access" ON coupons FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- RESTAURANT_SETTINGS POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public read" ON restaurant_settings FOR SELECT TO public USING (true);
CREATE POLICY "Allow admin full access" ON restaurant_settings FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- ORDERS POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public insert" ON orders FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Allow public read" ON orders FOR SELECT TO public USING (true);
CREATE POLICY "Allow admin full access" ON orders FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- RESERVATIONS POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public insert" ON reservations FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Allow admin full access" ON reservations FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- CONTACT_MESSAGES POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public insert" ON contact_messages FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Allow admin full access" ON contact_messages FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- FEEDBACK POLICIES
-- ------------------------------------------------
CREATE POLICY "Allow public insert" ON feedback FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Allow admin full access" ON feedback FOR ALL TO authenticated 
USING (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'))
WITH CHECK (auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com'));

-- ------------------------------------------------
-- USERS POLICIES
-- ------------------------------------------------
CREATE POLICY "Users can view own data" ON users
    FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Users can insert own data" ON users
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own data" ON users
    FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Admin can view all users" ON users
    FOR SELECT TO authenticated USING (
        auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com')
    );

-- ------------------------------------------------
-- ADDRESSES POLICIES
-- ------------------------------------------------
CREATE POLICY "Users can view own addresses" ON addresses
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own addresses" ON addresses
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own addresses" ON addresses
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own addresses" ON addresses
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ------------------------------------------------
-- COUNTERS POLICIES
-- ------------------------------------------------
CREATE POLICY "Anyone can read counters" ON counters
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Anyone can insert counters" ON counters
    FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Anyone can update counters" ON counters
    FOR UPDATE TO anon, authenticated USING (true);

-- ------------------------------------------------
-- SETTINGS POLICIES
-- ------------------------------------------------
CREATE POLICY "Admin can read settings" ON settings
    FOR SELECT TO authenticated USING (
        auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com')
    );

CREATE POLICY "Admin can insert settings" ON settings
    FOR INSERT TO authenticated WITH CHECK (
        auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com')
    );

CREATE POLICY "Admin can update settings" ON settings
    FOR UPDATE TO authenticated USING (
        auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com')
    );

-- ------------------------------------------------
-- RATING_COUNTS POLICIES
-- ------------------------------------------------
CREATE POLICY "rating_counts_select_policy" ON rating_counts
    FOR SELECT TO public USING (true);

CREATE POLICY "rating_counts_insert_policy" ON rating_counts
    FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "rating_counts_update_policy" ON rating_counts
    FOR UPDATE TO public USING (true) WITH CHECK (true);

CREATE POLICY "rating_counts_delete_policy" ON rating_counts
    FOR DELETE TO authenticated USING (
        auth.jwt() ->> 'email' IN ('team.celvix@gmail.com', 'viewnvibecafe@gmail.com')
    );

-- ================================================================
-- STEP 8: FINAL GRANTS
-- ================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT INSERT ON orders, reservations, contact_messages, feedback TO anon;

-- ================================================================
-- STEP 9: CREATE FUNCTIONS & TRIGGERS
-- ================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all tables
CREATE TRIGGER update_menu_updated_at BEFORE UPDATE ON menu FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reservations_updated_at BEFORE UPDATE ON reservations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON addresses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_counters_updated_at BEFORE UPDATE ON counters FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_restaurant_settings_updated_at BEFORE UPDATE ON restaurant_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_coupons_updated_at BEFORE UPDATE ON coupons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_contact_messages_updated_at BEFORE UPDATE ON contact_messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_feedback_updated_at BEFORE UPDATE ON feedback FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rating_counts_updated_at BEFORE UPDATE ON rating_counts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ================================================================
-- STEP 10: ENABLE REALTIME SUBSCRIPTIONS
-- ================================================================

DO $$ 
BEGIN 
  ALTER PUBLICATION supabase_realtime ADD TABLE orders; 
  ALTER PUBLICATION supabase_realtime ADD TABLE reservations; 
  ALTER PUBLICATION supabase_realtime ADD TABLE menu; 
  ALTER PUBLICATION supabase_realtime ADD TABLE coupons;
  ALTER PUBLICATION supabase_realtime ADD TABLE feedback;
  ALTER PUBLICATION supabase_realtime ADD TABLE rating_counts;
  ALTER PUBLICATION supabase_realtime ADD TABLE users;
  ALTER PUBLICATION supabase_realtime ADD TABLE contact_messages;
EXCEPTION WHEN OTHERS THEN NULL; 
END $$;

-- ================================================================
-- STEP 11: SEED INITIAL DATA
-- ================================================================

-- Default restaurant settings
INSERT INTO restaurant_settings (
    business_name, 
    locality, 
    phone, 
    whatsapp, 
    email, 
    address, 
    google_maps_link,
    google_review_link,
    free_delivery_threshold
) VALUES (
    'View N Vibe Café',
    'McLeod Ganj',
    '+91 75600 90700',
    '+91 75600 90700',
    'viewnvibecafe@gmail.com',
    'McLeod Ganj, Dharamshala, Himachal Pradesh, 176219',
    'https://maps.google.com',
    'https://g.page/r/YOUR_GOOGLE_REVIEW_LINK/review',
    399
);

-- Initialize order counter for today
INSERT INTO counters (id, count) VALUES (TO_CHAR(NOW(), 'YYYYMMDD'), 0);

-- Initialize rating counts for 4 and 5 stars
INSERT INTO rating_counts (star, count) VALUES (4, 0);
INSERT INTO rating_counts (star, count) VALUES (5, 0);

-- Sample menu structure (empty)
INSERT INTO menu (title, items) VALUES ('Main Menu', '[]'::jsonb);

-- ================================================================
-- SCHEMA COMPLETE!
-- ================================================================
-- All tables created with proper RLS policies
-- Admin emails: team.celvix@gmail.com, viewnvibecafe@gmail.com
-- ================================================================
