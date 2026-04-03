# Supabase Migration Guide

This document contains the SQL scripts needed to set up your Supabase database to work with View N Vibe.

## 1. Create Tables

Run these SQL scripts in your Supabase SQL Editor (Dashboard > SQL Editor):

### Users Table
```sql
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    email TEXT,
    phone TEXT,
    addresses JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY "Users can view their own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update their own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- Users can insert their own profile
CREATE POLICY "Users can insert their own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);
```

### Menu Table
```sql
CREATE TABLE IF NOT EXISTS public.menu (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    items JSONB DEFAULT '[]'::jsonb,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable Row Level Security
ALTER TABLE public.menu ENABLE ROW LEVEL SECURITY;

-- Anyone can read menu
CREATE POLICY "Menu is viewable by everyone" ON public.menu
    FOR SELECT USING (true);

-- Only authenticated users with specific email can modify menu
CREATE POLICY "Only admin can modify menu" ON public.menu
    FOR ALL USING (auth.jwt() ->> 'email' = 'team.celvix@gmail.com');
```

### Orders Table
```sql
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id TEXT UNIQUE,
    customer JSONB NOT NULL,
    type TEXT CHECK (type IN ('Delivery', 'Take-away')),
    address TEXT,
    items TEXT,
    total DECIMAL(10, 2) NOT NULL,
    status TEXT DEFAULT 'Accept Order',
    seen BOOLEAN DEFAULT false,
    show_notification TEXT DEFAULT 'new',
    location JSONB,
    applied_coupon JSONB,
    cart JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable Row Level Security
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Users can view their own orders
CREATE POLICY "Users can view their own orders" ON public.orders
    FOR SELECT USING (
        auth.uid()::text = (customer->>'uid')
        OR auth.jwt() ->> 'email' = 'team.celvix@gmail.com'
    );

-- Users can create orders
CREATE POLICY "Users can create orders" ON public.orders
    FOR INSERT WITH CHECK (true);

-- Only admin can update orders
CREATE POLICY "Admin can update orders" ON public.orders
    FOR UPDATE USING (auth.jwt() ->> 'email' = 'team.celvix@gmail.com');

-- Only admin can delete orders
CREATE POLICY "Admin can delete orders" ON public.orders
    FOR DELETE USING (auth.jwt() ->> 'email' = 'team.celvix@gmail.com');
```

### Reservations Table
```sql
CREATE TABLE IF NOT EXISTS public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,
    time TEXT NOT NULL,
    guests INTEGER NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    purpose TEXT,
    notes TEXT,
    status TEXT DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable Row Level Security
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- Anyone can create a reservation
CREATE POLICY "Anyone can create reservation" ON public.reservations
    FOR INSERT WITH CHECK (true);

-- Only admin can view all reservations
CREATE POLICY "Admin can view reservations" ON public.reservations
    FOR SELECT USING (auth.jwt() ->> 'email' = 'team.celvix@gmail.com');

-- Only admin can update reservations
CREATE POLICY "Admin can update reservations" ON public.reservations
    FOR UPDATE USING (auth.jwt() ->> 'email' = 'team.celvix@gmail.com');

-- Only admin can delete reservations
CREATE POLICY "Admin can delete reservations" ON public.reservations
    FOR DELETE USING (auth.jwt() ->> 'email' = 'team.celvix@gmail.com');
```

### Counters Table (for order ID generation)
```sql
CREATE TABLE IF NOT EXISTS public.counters (
    id TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Enable Row Level Security
ALTER TABLE public.counters ENABLE ROW LEVEL SECURITY;

-- Allow all operations (used internally for order ID generation)
CREATE POLICY "Counters are accessible" ON public.counters
    FOR ALL USING (true);
```

## 2. Enable Realtime

Go to Database > Replication and enable realtime for these tables:
- orders
- reservations
- menu

## 3. Set up Authentication

1. Go to Authentication > Providers
2. Enable Email authentication
3. (Optional) Enable Google OAuth:
   - Go to Google Cloud Console
   - Create OAuth 2.0 credentials
   - Add the Client ID and Secret to Supabase

## 4. Environment Variables

Create a `.env.local` file in your project root with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

You can find these values in your Supabase project settings under API.

## 5. Create Admin User

To access the dashboard, create a user with the email `team.celvix@gmail.com` in Authentication > Users.

---

## Data Migration (Optional)

If you have existing data in Firebase, you'll need to:
1. Export your Firestore data
2. Transform it to match the new table structure
3. Import it using Supabase's SQL Editor or the API
