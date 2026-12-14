# APEX BREWS - Supabase Production Deployment & Schema Guide

This guide walks you through deploying the Apex Brews database to **Supabase Cloud**, enabling authentication, configuring tables & Row-Level Security (RLS), and hooking up production environment keys.

---

## 1. Create Your Free Supabase Project

1. Go to [database.new](https://database.new) or [supabase.com](https://supabase.com).
2. Log in with GitHub or your email.
3. Click **"New Project"**.
4. Name your project: `apex-brews-production` (or similar).
5. Choose a secure database password and select the region nearest your primary customer base (e.g. Frankfurt / London for Europe, US East for America).
6. Click **"Create new project"** (takes ~60 seconds to provision).

---

## 2. Deploy Schema & Migrations

Once your project dashboard opens:

1. In the left-hand navigation, click **SQL Editor**.
2. Click **"+ New Query"**.
3. Copy the entire contents of [`supabase/schema.sql`](file:///c:/coffeexf1/supabase/schema.sql) from this repository.
4. Paste into the SQL Editor and click **Run** (green button).

### What this creates:
- **`user_rank`** ENUM (`'Rookie'`, `'Driver'`, `'Champion'`, `'Legend'`)
- **`profiles`** table (tracks driver rank, XP telemetry, credits, levels)
- **`products`** table (catalogue with real-time stock counts and pricing)
- **`orders`** table (order records, shipping details, VAT, B2B company tax fields)
- **`order_items`** table (line items linked by foreign keys)
- **Automatic User Trigger**: `handle_new_user()` creates an initial profile with 50 XP when someone signs up.
- **Row-Level Security (RLS)**: Protects user profile data and orders so users can only view their own records, while service role and admin endpoints manage fulfillment.

---

## 3. Retrieve Your Production API Credentials

1. In your Supabase dashboard, go to **Project Settings** (gear icon at bottom left).
2. Click **API** under Configuration.
3. Copy the following keys:
   - **Project URL** (e.g., `https://xyzcompany.supabase.co`)
   - **`anon` `public` key** (starts with `eyJ...` or `sb_publishable_...`)
   - **`service_role` `secret` key** (starts with `eyJ...` or `sb_secret_...` — *keep this confidential!*)

---

## 4. Configure Authentication & Redirect URLs

1. In the Supabase dashboard, navigate to **Authentication** -> **URL Configuration**.
2. Set **Site URL**:
   - For local development: `http://localhost:5173`
   - For production: `https://your-domain.com` (or your Netlify/Vercel URL)
3. Under **Redirect URLs**, add:
   - `http://localhost:5173/auth/callback`
   - `http://localhost:5173/**`
   - `https://your-domain.com/auth/callback`
   - `https://your-domain.com/**`
4. Under **Authentication** -> **Providers**:
   - Ensure **Email** is enabled.
   - (Optional) Enable Google OAuth if desired by supplying Google Cloud Client ID & Secret.

---

## 5. Add Keys to `.env.local`

Update your project's `.env.local` with your live Supabase credentials:

```bash
# Supabase Production Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_public_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_secret_key_here

# Site URL (Must match your domain or current test port)
NEXT_PUBLIC_SITE_URL=http://localhost:5173

# Stripe Live or Sandbox Keys
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# PayPal Live or Sandbox Keys
NEXT_PUBLIC_PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_SECRET=your_paypal_secret
PAYPAL_ENV=sandbox # Switch to 'live' for real transactions
```

---

## 6. Verification Test

To verify connectivity after adding the keys:
1. Restart your development server or visit [http://localhost:5173/auth](http://localhost:5173/auth).
2. Register a new test account.
3. Check your Supabase dashboard under **Table Editor -> profiles** to see your new user record and starting telemetry XP!
