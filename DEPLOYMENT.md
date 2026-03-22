# Deployment Guide

This guide covers the current production deployment of the Plant Care Dashboard.

## Current Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Production Setup                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Frontend (Vercel)                Backend (Railway)            │
│   ┌───────────────────┐           ┌───────────────────┐        │
│   │ React 18 + Vite   │  ──API──▶ │ Express + Prisma  │        │
│   │ Tailwind CSS      │           │ Node.js           │        │
│   │                   │           │                   │        │
│   │ Auto-deploys on   │           │ Auto-deploys on   │        │
│   │ push to main      │           │ push to main      │        │
│   └───────────────────┘           └────────┬──────────┘        │
│                                            │                    │
│   Domain:                                  │                    │
│   plant-care-app-gamma.vercel.app          │                    │
│                                   ┌────────▼──────────┐        │
│   Backend Domain:                 │ PostgreSQL         │        │
│   plant-care-app-production-      │ (Railway)          │        │
│   c265.up.railway.app             └───────────────────┘        │
│                                                                 │
│   External Services:                                            │
│   • Cloudinary (image storage)                                  │
│   • Anthropic Claude (AI health analysis)                       │
│   • OpenWeatherMap (weather data)                               │
│   • Resend (email delivery)                                     │
│   • Web Push (browser notifications)                            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Production URLs

| Service | URL | Platform |
|---------|-----|----------|
| Frontend | https://plant-care-app-gamma.vercel.app | Vercel |
| Backend API | https://plant-care-app-production-c265.up.railway.app | Railway |
| Health Check | https://plant-care-app-production-c265.up.railway.app/health | Railway |
| Database | PostgreSQL (Railway internal) | Railway |

## Prerequisites

- GitHub account
- Accounts on:
  - [Railway](https://railway.app/) (Backend + Database)
  - [Vercel](https://vercel.com/) (Frontend)
  - [Cloudinary](https://cloudinary.com/) (Image storage)
- API keys: Anthropic, OpenWeatherMap, Resend

## Step 1: Database Setup (Railway PostgreSQL)

1. Go to [Railway.app](https://railway.app/)
2. Sign in with GitHub
3. Click "New Project" → "Provision PostgreSQL"
4. Once created, go to "Connect" tab
5. Copy the "Postgres Connection URL"
6. Save this for your backend environment variables

## Step 2: Backend Deployment (Railway)

1. In the same Railway project, click "New" → "Deploy from GitHub repo"
2. Select `agatte/plant-care-app`
3. Configure:
   - **Root Directory**: `/` (repo root — required because the build also compiles the frontend)
   - **Branch**: main

4. The `railway.json` at repo root configures:
   - **Build Command**: `cd backend && npm install && cd ../frontend && npm install && npx vite build && cd ..`
   - **Start Command**: `cd backend && npm run start:prod`

5. Add Environment Variables:
   ```
   NODE_ENV=production
   PORT=5000
   DATABASE_URL=<from-step-1>
   JWT_SECRET=<random-string-min-32-chars>
   FRONTEND_URL=https://plant-care-app-gamma.vercel.app
   CLOUDINARY_CLOUD_NAME=<your-value>
   CLOUDINARY_API_KEY=<your-value>
   CLOUDINARY_API_SECRET=<your-value>
   ANTHROPIC_API_KEY=<your-value>
   ANTHROPIC_MODEL=claude-haiku-4-5-20251001
   OPENWEATHER_API_KEY=<your-value>
   RESEND_API_KEY=<your-value>
   VAPID_PUBLIC_KEY=<your-value>
   VAPID_PRIVATE_KEY=<your-value>
   CRON_SECRET=<random-string>
   ADMIN_EMAIL=<your-email>
   ```

6. Generate a public domain in Railway Networking settings
7. Deploy — Railway auto-deploys on every push to `main`

**Note:** The backend also builds and serves the frontend as static files (fallback). This means the backend URL also works as a full app.

## Step 3: Frontend Deployment (Vercel)

1. Go to [Vercel.com](https://vercel.com/)
2. Sign in with GitHub
3. Click "Add New" → "Project"
4. Import `agatte/plant-care-app` from GitHub

5. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

6. Add Environment Variable:
   ```
   VITE_API_URL=https://plant-care-app-production-c265.up.railway.app
   ```
   (No `/api` suffix — the frontend code appends it)

7. Click "Deploy"
8. Vercel auto-deploys on every push to `main`

## Step 4: Update Backend CORS

1. Go to Railway dashboard → plant-care-app service → Variables
2. Set `FRONTEND_URL` to your Vercel domain (e.g., `https://plant-care-app-gamma.vercel.app`)
3. Railway will auto-redeploy

## Deployment Workflow

For day-to-day changes:

1. Make changes locally
2. Increment `frontend/src/utils/version.js` if needed
3. Commit with convention: `verb: description` (e.g., `feat: add photo upload`)
4. Push to `main`
5. Both Railway and Vercel auto-deploy from the push
6. Verify: `curl -s https://plant-care-app-production-c265.up.railway.app/health`

**SSH workaround** (SSH is broken on dev machine):
```bash
git remote set-url origin https://github.com/agatte/plant-care-app.git
git push origin main
git remote set-url origin git@github.com:agatte/plant-care-app.git
```

## Troubleshooting

### CORS Errors
- Verify `FRONTEND_URL` on Railway matches the Vercel domain exactly
- Check `VITE_API_URL` on Vercel points to the Railway backend URL

### Build Failures
- **Railway**: Check Deployments tab for build logs
- **Vercel**: Check Deployments page for build output
- Verify all dependencies are in the correct `package.json`

### Database Connection Issues
- Ensure `DATABASE_URL` is correct in Railway variables
- Check Railway Postgres service is online

### Blank Page on iOS
- iOS Safari doesn't have `Notification` API in page context
- Any code referencing `Notification` must guard with `typeof Notification !== 'undefined'`
- This will crash the entire React app with no visible error

### Images Not Uploading
- Verify Cloudinary credentials
- Check API key permissions
- Monitor Cloudinary bandwidth usage

## Security Checklist

- ✅ Strong JWT_SECRET (min 32 characters)
- ✅ HTTPS on all endpoints (Railway and Vercel enforce this)
- ✅ CORS configured to specific frontend origin via FRONTEND_URL
- ✅ API keys in environment variables, never committed
- ✅ CRON_SECRET protects cron endpoints
- ✅ Database accessible only via Railway internal network

## Cost

All services have free/hobby tiers:

| Service | Plan | Limit |
|---------|------|-------|
| Railway | Hobby ($5/mo credit) | 500 hours, 512MB RAM |
| Vercel | Hobby (free) | Unlimited deploys, 100GB bandwidth |
| Cloudinary | Free | 25GB storage, 25GB bandwidth |
| Anthropic | Pay per use | ~$0.001 per health analysis |
| OpenWeatherMap | Free | 1,000 calls/day |
| Resend | Free | 100 emails/day |

## Repository

- **GitHub**: https://github.com/agatte/plant-care-app
- **Branch**: `main`
- **Dev environment**: Windows PC (`F:\plant-care-app`)
- **iOS dev**: macOS (`~/plant-care-app`)
