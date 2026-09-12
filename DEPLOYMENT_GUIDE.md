# 🚀 TripTrail Production Deployment Guide

This guide details everything you need to deploy **TripTrail** (Frontend + Backend + PostgreSQL Database) reliably and securely at **ultra-low cost ($0 to $5/month)** for your pilot release, followed by scaling steps to handle thousands of concurrent travelers.

---

## 📊 1. Deployment Architecture & Cost Comparison

| Component | Pilot Option A ($0 / mo) | Pilot Option B (~$5 / mo) | Scale-Up Production ($20+ / mo) |
| :--- | :--- | :--- | :--- |
| **Frontend** | Vercel / Cloudflare Pages (Free) | Vercel (Free) | Vercel Pro / Cloudflare Enterprise |
| **Backend API** | Render Free Tier (512MB RAM) | Railway.app Hobby ($5/mo) | AWS ECS / Google Cloud Run / Render Pro |
| **Database** | Neon.tech Serverless Postgres (Free 0.5GB) | Neon.tech (Free Tier) | Neon Scale / AWS RDS Postgres with PgBouncer |
| **AI Proxy** | Server-side Gemini 3 Flash-Lite / 3.7 | Server-side Gemini 3 Flash-Lite | Redis Cache + Rate Throttling |
| **Photos / Media** | Cloudflare R2 (10GB Free, $0 egress) | Cloudflare R2 (Free Tier) | Cloudflare R2 / AWS S3 with CDN Edge |
| **Total Monthly Cost** | **$0.00 / month** | **~$5.00 / month (Zero Cold Starts)** | **Usage-based** |

---

## 🛠️ 2. Recommended Setup: Vercel + Render/Railway + Neon (Step-by-Step)

### Step 1: Create a Free PostgreSQL Database (Neon.tech)
1. Go to [Neon.tech](https://neon.tech) and sign up (Free).
2. Click **Create Project** $\rightarrow$ Name it `triptrail-db` $\rightarrow$ Select the region closest to your users.
3. Copy the provided **Connection String** (e.g. `postgresql://user:pass@ep-cool-fog-123456.us-east-2.aws.neon.tech/neondb?sslmode=require`).

---

### Step 2: Deploy the Backend Service (Render.com or Railway)

#### Deploying on Render (Free or $7/mo):
1. Go to [Render.com](https://render.com) and create an account.
2. Click **New +** $\rightarrow$ **Web Service** $\rightarrow$ Connect your GitHub repository.
3. Configure the service settings:
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npx prisma db push --accept-data-loss && npm run build`
   - **Start Command**: `npm start`
4. Add the following **Environment Variables**:
   ```ini
   NODE_ENV=production
   PORT=5000
   DATABASE_URL=postgresql://user:pass@ep-cool-fog-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   JWT_SECRET=your_super_secret_random_32_character_string_here
   GEMINI_API_KEY=your_google_gemini_api_key
   CORS_ORIGIN=https://your-app-name.vercel.app
   ```
5. Click **Create Web Service**.
6. Once deployed, copy your backend URL (e.g. `https://triptrail-api.onrender.com`).

#### Deploying on Railway (Alternative - Zero Cold Starts for $5/mo):
1. Go to [Railway.app](https://railway.app) $\rightarrow$ **New Project** $\rightarrow$ **Deploy from GitHub repo**.
2. Set Root Directory to `server`.
3. Add the same Environment Variables listed above.

---

### Step 3: Deploy the Frontend (Vercel)
1. Go to [Vercel.com](https://vercel.com) $\rightarrow$ Click **Add New Project** $\rightarrow$ Import your GitHub repository.
2. Configure settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variables:
   ```ini
   VITE_API_URL=https://triptrail-api.onrender.com/api
   VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
   ```
4. Click **Deploy**.
5. Once your Vercel URL is live (e.g., `https://triptrail.vercel.app`), go back to your backend environment variables on Render/Railway and ensure `CORS_ORIGIN` matches this URL.

---

## 🔒 3. Security & Privacy Hardening Checklist

- [x] **No Leaked AI Keys**: Your `GEMINI_API_KEY` lives exclusively in the backend environment variables. Client bundles never contain the secret key.
- [x] **Strict Multi-Tenant Isolation**: Trips and memories have user-level ownership checks (`userId`). Private trips cannot be read or modified by other accounts.
- [x] **Brute-Force Protection**: Strict rate limiters protect `/api/auth/login` and `/api/auth/register` (max 25 attempts/15 min).
- [x] **AI Burst Protection**: A short server-side request-rate limiter protects `/api/ai/generate` from automated bursts while keeping itinerary generation freely available.
- [x] **Secure Headers**: `helmet` is enabled with CORS origin restrictions and content security policies.
- [x] **Password Security**: Passwords are salted and hashed using `bcrypt` (12 rounds) before storage.

---

## 🐳 4. Local Container Testing with Docker Compose

To test the entire stack locally with PostgreSQL:
```bash
# 1. Set your Gemini API key in terminal
export GEMINI_API_KEY="your_api_key_here"

# 2. Build and start backend + PostgreSQL database
docker-compose up --build
```
Your backend will be available at `http://localhost:5000/api/health` and connected to local PostgreSQL.

---

## 📈 5. Future Scaling Roadmap (10k+ Daily Active Users)

1. **Redis Caching (Upstash Free Tier)**:
   - Cache popular destination blueprints (e.g., "Kyoto 5 Days", "Paris 3 Days") in Redis for 48 hours to reduce Gemini API costs by over 70%.
2. **Cloudflare R2 for Photo Uploads**:
   - For user trip photos and memories, generate presigned PUT URLs to upload directly from the browser to Cloudflare R2, bypassing your API server bandwidth with zero egress charges.
3. **Database Connection Pooling**:
   - When scaling beyond 100 concurrent users, enable Neon's connection pooler endpoint (`-pooler` suffix on PostgreSQL connection string) with PgBouncer.
