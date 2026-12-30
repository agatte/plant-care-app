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
│   • OpenAI (photo analysis and quiz explanations)               │
│   • OpenWeatherMap (weather data)                               │
│   • Brevo (email delivery)                                      │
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
- Optional integrations use Cloudinary, OpenAI, OpenWeatherMap and Brevo.

## Step 1: Database Setup (Railway PostgreSQL)

1. Go to [Railway.app](https://railway.app/)
2. Sign in with GitHub
3. Click "New Project" → "Provision PostgreSQL"
4. Once created, go to "Connect" tab
5. Copy the "Postgres Connection URL"
6. Save this for your backend environment variables

## Step 2: Backend Deployment (Railway)

For the existing app, use the saved settings on the `plant-care-app` service.
The build also compiles the frontend, so it needs both directories.

| Setting | Value |
| --- | --- |
| Source | `agatte/plant-care-app` on `main` |
| Root directory | `/` |
| Builder | Railpack |
| Build | `cd backend && npm install && cd ../frontend && npm install && npx vite build && cd ..` |
| Start | `cd backend && npm run start:prod` |
| Restart | [Default on failure, up to 10 restarts](https://docs.railway.com/deployments/restart-policy) |

Railway [retires legacy JSON configuration](https://docs.railway.com/config-as-code)
on January 1, 2027. The service already stores both commands. The last successful
deployment used Railpack. All three legacy files name Nixpacks. Leave the files
in place until any [explicit config path](https://docs.railway.com/infrastructure-as-code#migrating-from-config-as-code)
has been checked. The nested files describe separate builds and are unsuitable
for this root deployment.

Before an approved release, confirm the saved settings above and a current
backup. Startup runs Prisma migrations and then adjusts watering schedules.
On the first release after the cutoff, verify the builder and commands in the
deployment details, database connectivity at `/health`, and a fresh authenticated
plant list. A cached Home Hub summary cannot verify a new release.

The local [care migration](backend/prisma/migrations/20261229013500_care_checks/migration.sql)
adds a nullable base interval and a separate soil history table. The following
[light and mix migration](backend/prisma/migrations/20261229025500_light_conditions/migration.sql)
adds three optional plant settings. Existing rows keep all three unknown. Review
the migration list and verify a restorable backup before approving a release. The local
sample rehearses the upgrade with synthetic data. Check both the [original totals](tools/local-preview/recovery-check.sql)
and [soil totals](tools/local-preview/soil-recovery-check.sql) on an isolated restore
of an upgraded database. Older exports have no soil table. Photo files are hosted separately.

For a new installation, configure the service as above and add environment variables.
   ```
   NODE_ENV=production
   PORT=5000
   DATABASE_URL=<from-step-1>
   JWT_SECRET=<random-string-min-32-chars>
   FRONTEND_URL=https://plant-care-app-gamma.vercel.app
   CLOUDINARY_CLOUD_NAME=<your-value>
   CLOUDINARY_API_KEY=<your-value>
   CLOUDINARY_API_SECRET=<your-value>
   OPENAI_API_KEY=
   OPENAI_MODEL=gpt-6.1-terra
   OPENWEATHER_API_KEY=<your-value>
   BREVO_API_KEY=<your-value>
   VAPID_PUBLIC_KEY=<your-value>
   VAPID_PRIVATE_KEY=<your-value>
   CRON_SECRET=<random-string>
   ADMIN_EMAIL=<your-email>
   ```

Expose only the web service through a public domain. A push to `main` can deploy it.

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

Keep `OPENAI_API_KEY` in the backend secret settings only. Leave it empty until API costs and data sharing are approved. The default model supports image inputs and structured outputs. A replacement must also support low reasoning effort on the Responses API. Verify both features with synthetic data before using real photos. A ChatGPT subscription has [separate billing](https://help.openai.com/en/articles/8156019).

| Service | Plan | Limit |
|---------|------|-------|
| Railway | Hobby ($5/mo credit) | 500 hours, 512MB RAM |
| Vercel | Hobby (free) | Unlimited deploys, 100GB bandwidth |
| Cloudinary | Free | 25GB storage, 25GB bandwidth |
| OpenAI | Optional, pay per use | [Model and token pricing](https://openai.com/api/pricing/) varies with the image, context and response |
| OpenWeatherMap | Free | 1,000 calls/day |
| Brevo | Account dependent | Check the sending account |

## Repository

- **GitHub**: https://github.com/agatte/plant-care-app
- **Branch**: `main`
- **Dev environment**: Windows PC (`F:\plant-care-app`)
- **iOS dev**: macOS (`~/plant-care-app`)
