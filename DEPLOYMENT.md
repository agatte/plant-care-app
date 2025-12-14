# Deployment Guide

This guide covers deploying your Plant Care Dashboard to production using free tiers of popular hosting services.

## Prerequisites

- GitHub account
- Accounts on hosting platforms (free tiers):
  - Railway or Supabase (Database)
  - Render or Railway (Backend)
  - Vercel or Netlify (Frontend)
- Cloudinary account (for image storage)
- Anthropic API key (for AI features)

## Step 1: Database Setup

### Option A: Railway PostgreSQL

1. Go to [Railway.app](https://railway.app/)
2. Sign in with GitHub
3. Click "New Project" → "Provision PostgreSQL"
4. Once created, go to "Connect" tab
5. Copy the "Postgres Connection URL"
6. Save this for your backend `.env`

### Option B: Supabase PostgreSQL

1. Go to [Supabase.com](https://supabase.com/)
2. Create a new project
3. Wait for project to finish setting up
4. Go to Settings → Database
5. Copy the "Connection String" (URI format)
6. Replace `[YOUR-PASSWORD]` with your database password
7. Save this for your backend `.env`

## Step 2: Backend Deployment (Render)

1. Push your code to GitHub if you haven't already

2. Go to [Render.com](https://render.com/)
3. Sign in with GitHub
4. Click "New" → "Web Service"
5. Connect your GitHub repository

6. Configure the service:
   - **Name**: plant-care-backend
   - **Region**: Choose closest to you
   - **Branch**: main
   - **Root Directory**: backend
   - **Runtime**: Node
   - **Build Command**: `npm install && npx prisma generate && npx prisma migrate deploy`
   - **Start Command**: `npm start`

7. Add Environment Variables:
   ```
   DATABASE_URL=<your-database-url-from-step-1>
   JWT_SECRET=<generate-random-string>
   CLOUDINARY_CLOUD_NAME=<your-cloudinary-name>
   CLOUDINARY_API_KEY=<your-cloudinary-key>
   CLOUDINARY_API_SECRET=<your-cloudinary-secret>
   ANTHROPIC_API_KEY=<your-anthropic-key>
   NODE_ENV=production
   FRONTEND_URL=<will-add-after-frontend-deployment>
   ```

8. Click "Create Web Service"
9. Wait for deployment (5-10 minutes)
10. Copy your backend URL (e.g., `https://plant-care-backend.onrender.com`)

## Step 3: Frontend Deployment (Vercel)

1. Go to [Vercel.com](https://vercel.com/)
2. Sign in with GitHub
3. Click "Add New" → "Project"
4. Import your GitHub repository

5. Configure the project:
   - **Framework Preset**: Vite
   - **Root Directory**: frontend
   - **Build Command**: `npm run build`
   - **Output Directory**: dist

6. Add Environment Variable:
   ```
   VITE_API_URL=<your-backend-url-from-step-2>/api
   ```
   Example: `https://plant-care-backend.onrender.com/api`

7. Click "Deploy"
8. Wait for deployment (2-3 minutes)
9. Copy your frontend URL (e.g., `https://plant-care.vercel.app`)

## Step 4: Update Backend CORS

1. Go back to Render dashboard
2. Open your backend service
3. Go to "Environment" tab
4. Update `FRONTEND_URL` with your Vercel URL from Step 3
5. Click "Save Changes"
6. Service will automatically redeploy

## Step 5: Test Your Deployment

1. Visit your Vercel URL
2. Create an account
3. Add a test plant
4. Test watering functionality
5. Test health analysis with a plant photo

## Alternative Deployment Options

### Backend on Railway

1. Go to [Railway.app](https://railway.app/)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Add environment variables (same as Render)
5. Set start command: `cd backend && npm start`
6. Deploy!

### Frontend on Netlify

1. Go to [Netlify.com](https://netlify.com/)
2. Click "Add new site" → "Import an existing project"
3. Connect to GitHub and select your repo
4. Configure:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `frontend/dist`
5. Add environment variable: `VITE_API_URL`
6. Deploy!

## Cost Estimates

All services mentioned have free tiers:

- **Railway**: 500 hours/month, $5 credit
- **Render**: Free tier available with limitations
- **Vercel**: Unlimited deployments, 100GB bandwidth
- **Netlify**: 100GB bandwidth, 300 build minutes
- **Supabase**: 500MB database, 1GB file storage
- **Cloudinary**: 25 GB storage, 25 GB bandwidth

For a personal project with 3-10 plants, you should stay well within free tiers.

## Upgrading to Paid Plans

If your app grows, consider:
- **Backend**: Render Starter ($7/mo) or Railway Hobby ($5/mo)
- **Database**: Railway ($5/mo) or Supabase Pro ($25/mo)
- **Cloudinary**: Plus plan ($89/mo) for more storage

## Monitoring

### Render
- View logs in dashboard
- Set up health checks
- Monitor resource usage

### Vercel
- Analytics dashboard
- Deployment history
- Real-time logs

## Troubleshooting

### Database Connection Issues
- Ensure DATABASE_URL is correct
- Check database is running
- Verify network settings allow connections

### CORS Errors
- Verify FRONTEND_URL in backend .env
- Check VITE_API_URL in frontend .env
- Ensure both URLs are correct

### Build Failures
- Check build logs for errors
- Verify all dependencies are in package.json
- Ensure Node version compatibility

### Images Not Uploading
- Verify Cloudinary credentials
- Check API key permissions
- Monitor Cloudinary bandwidth usage

## Security Checklist

- ✅ Use strong JWT_SECRET (min 32 characters)
- ✅ Enable HTTPS on all endpoints
- ✅ Set up proper CORS policies
- ✅ Keep API keys secret
- ✅ Use environment variables for all secrets
- ✅ Enable database backups
- ✅ Monitor API usage

## Maintenance

### Regular Tasks
- Monitor error logs weekly
- Check database size monthly
- Update dependencies quarterly
- Review API usage monthly
- Test critical features after updates

### Backup Strategy
- Supabase: Automatic daily backups
- Railway: Manual backups via CLI
- Consider exporting data monthly

---

Need help? Open an issue on GitHub!
