# Plant Care App - Complete Project Context & iOS Setup Guide

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Deployment Information](#deployment-information)
5. [iOS App Setup (In Progress)](#ios-app-setup-in-progress)
6. [Complete Feature List](#complete-feature-list)
7. [API Keys & Environment Variables](#api-keys--environment-variables)
8. [Git Repository](#git-repository)
9. [Next Steps for iOS](#next-steps-for-ios)

---

## 📱 Project Overview

**Plant Care Dashboard** is a full-stack web and mobile application for managing houseplant care. Users can:
- Track multiple plants with photos
- Get AI-powered health analysis (using Claude API)
- Receive smart watering reminders based on weather
- Manage watering schedules with custom dates
- Get plant care tips from a built-in database
- Use dark mode throughout the app
- Verify email addresses for account security

**Current Status:**
- ✅ Fully deployed web app (production-ready)
- ✅ Backend API deployed to Railway
- ✅ Frontend deployed to Railway
- ✅ PostgreSQL database configured
- ✅ All features tested and working
- 🔄 iOS conversion started (Capacitor installed, ready for Mac)

---

## 🛠️ Technology Stack

### Frontend
- **Framework:** React 18 with Vite
- **Routing:** React Router v6
- **Styling:** Tailwind CSS with custom dark mode
- **Icons:** Lucide React
- **State Management:** React Context API (AuthContext)
- **API Client:** Axios
- **Mobile:** Capacitor 6 (for iOS/Android conversion)

### Backend
- **Runtime:** Node.js 18
- **Framework:** Express.js
- **Database ORM:** Prisma
- **Authentication:** JWT (jsonwebtoken) + bcryptjs
- **File Uploads:** express-fileupload
- **CORS:** Configured for production frontend
- **Logging:** Morgan

### Database
- **Type:** PostgreSQL
- **Host:** Railway
- **ORM:** Prisma 5.22.0
- **Schema:** User, Plant, WateringLog, HealthCheck, PlantCareTip tables

### External Services
- **Image Storage:** Cloudinary
- **Email:** Resend (email verification)
- **AI Analysis:** Anthropic Claude API
- **Weather:** OpenWeatherMap API
- **Hosting:** Railway (backend + frontend + database)

---

## 📁 Project Structure

```
F:\plant-care-app\
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── cloudinary.js        # Cloudinary config
│   │   │   └── database.js          # Prisma client
│   │   ├── controllers/
│   │   │   ├── authController.js    # Login, register, verify email
│   │   │   ├── plantController.js   # CRUD for plants
│   │   │   ├── healthController.js  # AI health analysis
│   │   │   ├── wateringController.js # Watering logs
│   │   │   └── tipsController.js    # Plant care tips
│   │   ├── middleware/
│   │   │   └── auth.js              # JWT verification
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── plantRoutes.js
│   │   │   ├── healthRoutes.js
│   │   │   ├── wateringRoutes.js
│   │   │   ├── weatherRoutes.js
│   │   │   └── tipsRoutes.js
│   │   ├── services/
│   │   │   ├── aiService.js         # Claude API + watering calc
│   │   │   ├── weatherService.js    # OpenWeatherMap
│   │   │   └── emailService.js      # Resend email service
│   │   └── server.js                # Main Express app
│   ├── prisma/
│   │   ├── schema.prisma            # Database schema
│   │   └── migrations/              # Database migrations
│   ├── package.json                 # Backend dependencies
│   └── .env                         # Environment variables (NOT committed)
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── PlantCard.jsx        # Plant card component
│   │   │   └── ThemeToggle.jsx      # Dark mode toggle
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.jsx            # Login page (with validation)
│   │   │   ├── Register.jsx         # Registration (password validation)
│   │   │   ├── Dashboard.jsx        # Main dashboard
│   │   │   ├── AddPlant.jsx         # 4-step plant creation
│   │   │   ├── PlantDetail.jsx      # Individual plant view
│   │   │   ├── VerifyEmail.jsx      # Email verification page
│   │   │   └── PlantCareTips.jsx    # Plant care tips database
│   │   ├── utils/
│   │   │   └── api.js               # Axios API configuration
│   │   ├── App.jsx                  # Main app component
│   │   ├── index.css                # Tailwind + custom CSS
│   │   └── main.jsx                 # React entry point
│   ├── public/                      # Static assets
│   ├── ios/                         # Capacitor iOS project (generated)
│   ├── dist/                        # Production build (generated)
│   ├── package.json                 # Frontend dependencies
│   ├── capacitor.config.json        # Capacitor configuration
│   ├── vite.config.js               # Vite build configuration
│   └── tailwind.config.js           # Tailwind CSS configuration
│
├── DEPLOYMENT.md                    # Deployment documentation
├── README.md                        # Project README
└── .gitignore                       # Git ignore rules
```

---

## 🌐 Deployment Information

### Production URLs
- **Frontend:** https://outstanding-commitment-production.up.railway.app
- **Backend API:** https://plant-care-app-production-c265.up.railway.app
- **Health Check:** https://plant-care-app-production-c265.up.railway.app/health

### Railway Project Structure
**Project Name:** One consolidated project (latest setup)

**Services:**
1. **PostgreSQL Database**
   - Service: postgres
   - DATABASE_URL automatically provided to backend

2. **Backend Service**
   - Root Directory: `/backend`
   - Build Command: `npm install`
   - Start Command: `npm run start:prod` (runs migrations + starts server)
   - Port: 5000
   - Auto-deploys on git push to main

3. **Frontend Service**
   - Root Directory: `/frontend`
   - Build Command: `npm run build`
   - Start Command: `npx serve -s dist`
   - Auto-deploys on git push to main

### Deployment Workflow
1. Make changes locally
2. Test locally (backend: `npm run dev`, frontend: `npm run dev`)
3. Commit to git
4. Push to GitHub (`git push origin main`)
5. Railway auto-deploys both services
6. Check deployment logs in Railway dashboard

### Important Configuration Files

**backend/package.json:**
```json
{
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "npm run start:prod",
    "start:prod": "npx prisma generate && npx prisma migrate deploy && node src/server.js"
  }
}
```

**frontend/vite.config.js:**
```javascript
export default {
  server: {
    proxy: {
      '/api': 'http://localhost:5000'
    }
  }
}
```

**frontend/src/utils/api.js:**
```javascript
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const API_URL = `${API_BASE}/api`;
```

---

## 📱 iOS App Setup (In Progress)

### What We've Done So Far

1. ✅ **Installed Capacitor** in the frontend directory:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/ios
   ```

2. ✅ **Initialized Capacitor:**
   - App Name: `Plant Care`
   - Package ID: `com.agatte.plantcare`
   - Web Directory: `dist`

3. ✅ **Added iOS Platform:**
   ```bash
   npx cap add ios
   ```
   - Created `frontend/ios/` directory with Xcode project

4. ✅ **Built and Synced:**
   ```bash
   npm run build
   npx cap sync
   ```

5. ✅ **Configured for Production:**
   - Updated `capacitor.config.json` to point to Railway production URL
   - App will load from: `https://outstanding-commitment-production.up.railway.app`

### Current Capacitor Configuration

**File: `frontend/capacitor.config.json`**
```json
{
  "appId": "com.agatte.plantcare",
  "appName": "Plant Care",
  "webDir": "dist",
  "server": {
    "url": "https://outstanding-commitment-production.up.railway.app",
    "cleartext": true
  },
  "ios": {
    "contentInset": "always"
  }
}
```

### iOS Project Location
- **Xcode Project:** `F:\plant-care-app\frontend\ios\App\App.xcodeproj`
- **Workspace:** `F:\plant-care-app\frontend\ios\App\App.xcworkspace` (use this one)

---

## ✨ Complete Feature List

### Authentication & User Management
- ✅ User registration with validation
- ✅ Email verification (Resend API)
  - Verification link sent on registration
  - 24-hour expiration
  - Resend verification option
  - Yellow banner for unverified users
- ✅ Login with JWT authentication
- ✅ Logout functionality
- ✅ Password requirements:
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number
  - At least 1 special character
  - Real-time validation with visual checklist
- ✅ Email format validation
- ✅ Name validation (min 2 characters)
- ✅ Location validation (optional)
- ✅ Inline error messages with red borders
- ✅ Token stored in localStorage
- ✅ Auto-login on page refresh
- ✅ Protected routes

### Plant Management
- ✅ View all user's plants on dashboard
- ✅ Add new plant with 4-step wizard:
  1. Basic info (name, type)
  2. Location & pot size
  3. Light level
  4. Photo upload & notes
- ✅ Plant type selection (common types + custom)
- ✅ Location dropdown (Living room, Bedroom, Kitchen, etc.)
- ✅ Light level with descriptions
- ✅ Photo upload to Cloudinary
- ✅ Edit plant details
- ✅ Delete plants
- ✅ View individual plant details
- ✅ Plant statistics on dashboard:
  - Total plants count
  - Plants needing water
  - Healthy plants
  - Plants needing attention

### Watering System
- ✅ Smart watering schedule calculation based on:
  - Plant type
  - Pot size
  - Location
  - Light level
  - Current weather/temperature
- ✅ Manual watering date picker (can set custom past dates)
- ✅ "Already Watered" button
- ✅ Next watering date display
- ✅ Days until next watering
- ✅ Watering history log
- ✅ Visual indicators (water droplet icon)
- ✅ Automatic schedule recalculation on watering

### AI Health Analysis
- ✅ Upload plant photo for health check
- ✅ Claude AI analysis providing:
  - Overall health status
  - Specific issues detected
  - Care recommendations
- ✅ Health check history (last 5 checks stored)
- ✅ Health status indicator on plant cards
- ✅ Detailed health analysis view

### Weather Integration
- ✅ Current weather display on dashboard
- ✅ Location-based weather (uses user's location)
- ✅ Temperature and "feels like" display
- ✅ Humidity percentage
- ✅ Weather conditions (e.g., "Fog")
- ✅ Watering impact recommendations:
  - Hot/dry weather → water more
  - Cool/humid weather → water less
  - Rain → skip watering
- ✅ Weather icons/indicators

### Plant Care Tips Database
- ✅ Browse curated plant care tips
- ✅ Filter by:
  - Plant type (Pothos, Snake Plant, Monstera, etc.)
  - Category (Watering, Light, Soil, etc.)
  - Season (Spring, Summer, Fall, Winter, Year-round)
- ✅ Search functionality
- ✅ Detailed tip cards with:
  - Title
  - Full description
  - Applicable categories and seasons
- ✅ Pre-seeded database with common plant tips

### UI/UX Features
- ✅ Complete dark mode support
  - Toggle in navigation
  - Persists across sessions (localStorage)
  - All pages styled for dark mode
  - Smooth transitions
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Loading states
- ✅ Error handling with user-friendly messages
- ✅ Success notifications
- ✅ Skeleton loading for better UX
- ✅ Empty states with helpful messages
- ✅ Gradient backgrounds
- ✅ Custom color scheme (green primary theme)
- ✅ Smooth animations and transitions

### Data Persistence & Sync
- ✅ PostgreSQL database
- ✅ Multi-device sync (data stored server-side)
- ✅ Real-time updates
- ✅ Optimistic UI updates
- ✅ Data validation on both frontend and backend

### Security Features
- ✅ Password hashing (bcrypt)
- ✅ JWT token authentication
- ✅ Protected API endpoints
- ✅ CORS configuration
- ✅ Input sanitization
- ✅ Email verification required
- ✅ Server-side validation matches frontend
- ✅ SQL injection prevention (Prisma ORM)
- ✅ XSS protection

---

## 🔑 API Keys & Environment Variables

### Backend Environment Variables (Railway)

**Service:** Backend
**Location:** Railway → Backend Service → Variables

```
DATABASE_URL=<auto-provided-by-railway-postgres>
JWT_SECRET=<base64-random-string>
FRONTEND_URL=https://outstanding-commitment-production.up.railway.app
PORT=5000

# Cloudinary
CLOUDINARY_CLOUD_NAME=<your-cloudinary-name>
CLOUDINARY_API_KEY=<your-cloudinary-key>
CLOUDINARY_API_SECRET=<your-cloudinary-secret>

# Resend Email
RESEND_API_KEY=<your-resend-api-key>

# Anthropic AI
ANTHROPIC_API_KEY=<your-anthropic-key>

# Weather
OPENWEATHER_API_KEY=<your-openweather-key>
```

**Important Notes:**
- `DATABASE_URL` is automatically set by Railway when PostgreSQL is added
- `FRONTEND_URL` must include `https://` prefix
- Email verification only works for the email address registered with Resend (free tier limitation)

### Frontend Environment Variables (Railway)

**Service:** Frontend
**Location:** Railway → Frontend Service → Variables

```
VITE_API_URL=https://plant-care-app-production-c265.up.railway.app
```

**Note:** No `/api` suffix - the frontend code adds this automatically

### Local Development Environment Variables

**File:** `backend/.env` (NOT committed to git)
```
DATABASE_URL=postgresql://user:password@localhost:5432/plantcare?schema=public
JWT_SECRET=your-local-jwt-secret
FRONTEND_URL=http://localhost:5173
PORT=5000
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
RESEND_API_KEY=...
ANTHROPIC_API_KEY=...
OPENWEATHER_API_KEY=...
```

**File:** `frontend/.env.local` (NOT committed to git)
```
VITE_API_URL=http://localhost:5000
```

---

## 🔗 Git Repository

**Repository:** https://github.com/agatte/plant-care-app

### Branch Structure
- **main:** Production branch (auto-deploys to Railway)

### Commit Workflow
```bash
cd F:\plant-care-app
git add .
git commit -m "Description of changes"
git push origin main
```

### Important Git Notes
- `.env` files are gitignored (never committed)
- `node_modules/` are gitignored
- `dist/` build folder is gitignored
- Railway pulls from GitHub main branch
- Both backend and frontend auto-deploy on push

### .gitignore Includes
```
node_modules/
.env
.env.local
dist/
build/
*.log
.DS_Store
```

---

## 📱 Next Steps for iOS (On Mac)

### Prerequisites on Mac
1. ✅ **Xcode** installed (from Mac App Store)
2. ✅ **Xcode Command Line Tools:**
   ```bash
   xcode-select --install
   ```
3. ✅ **Apple Developer Account** (free or paid)
4. ✅ **iPhone** with cable
5. ✅ **Project files** copied to Mac

### Step-by-Step iOS Setup on Mac

#### 1. Copy Project to Mac
```bash
# On Mac, clone or copy the project
git clone https://github.com/agatte/plant-care-app.git
cd plant-care-app/frontend
```

#### 2. Install Dependencies
```bash
npm install
```

#### 3. Verify Capacitor Config
Check that `capacitor.config.json` has the production URL:
```json
{
  "server": {
    "url": "https://outstanding-commitment-production.up.railway.app"
  }
}
```

#### 4. Build and Sync
```bash
npm run build
npx cap sync
```

#### 5. Open in Xcode
```bash
npx cap open ios
```

This opens Xcode with your iOS project.

#### 6. Configure Signing in Xcode

1. **Click on "App" project** in the left sidebar
2. **Select the "App" target** under TARGETS
3. **Go to "Signing & Capabilities" tab**
4. **Check "Automatically manage signing"**
5. **Select your Apple ID team** from dropdown
6. **Bundle Identifier:** Should already be `com.agatte.plantcare`

If you don't see your team:
- Click "Add Account" in the team dropdown
- Sign in with your Apple ID
- Close preferences and try again

#### 7. Connect iPhone

1. **Plug iPhone into Mac** with USB cable
2. **Trust the Mac** on iPhone (popup will appear)
3. **Enable Developer Mode** on iPhone:
   - Settings → Privacy & Security → Developer Mode → ON
   - Restart iPhone when prompted

#### 8. Select Device

In Xcode toolbar at the top:
1. Click on the device dropdown (next to "App")
2. Select your **physical iPhone** (not Simulator)

#### 9. Build and Run

1. **Click the Play button** (▶️) in Xcode toolbar
2. **Wait for build** (first build takes a few minutes)
3. **Trust Developer** on iPhone:
   - Settings → General → VPN & Device Management
   - Tap your Apple ID
   - Tap "Trust"
4. **App should launch** on your iPhone!

#### 10. Test on Device

The app should now:
- ✅ Load the production website
- ✅ Allow login/registration
- ✅ Access camera for plant photos
- ✅ Store authentication persistently
- ✅ Work like a native app

### Troubleshooting Common iOS Issues

**Build Failed - Signing Error:**
- Make sure you're signed in with Apple ID in Xcode
- Try changing Bundle Identifier to something unique: `com.YOURNAME.plantcare`

**App Crashes on Launch:**
- Check Xcode console for errors
- Verify `capacitor.config.json` has correct production URL
- Run `npx cap sync` again

**Camera Not Working:**
- Need to add camera permission in `ios/App/App/Info.plist`:
```xml
<key>NSCameraUsageDescription</key>
<string>Take photos of your plants for health analysis</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>Choose plant photos from your library</string>
```
- Then rebuild

**App Displays Blank Screen:**
- Check that production URLs are accessible
- Verify `server.url` in capacitor config
- Check Network tab in Safari Web Inspector (connect iPhone, enable Web Inspector)

**"Untrusted Developer" on iPhone:**
- Settings → General → VPN & Device Management
- Tap your Apple ID → Trust

### Debugging on iPhone

1. **Connect iPhone to Mac**
2. **Open Safari on Mac**
3. **Safari → Develop → [Your iPhone Name] → localhost**
4. **Use Safari Web Inspector** to debug like Chrome DevTools

---

## 🔄 Updating the iOS App After Code Changes

Whenever you make changes to the web app:

```bash
# On Mac
cd plant-care-app/frontend

# Pull latest changes
git pull origin main

# Install any new dependencies
npm install

# Rebuild web app
npm run build

# Sync to iOS
npx cap sync

# Open in Xcode (if not already open)
npx cap open ios

# Then build and run in Xcode
```

**Note:** You don't need to rebuild the iOS native code unless you:
- Change Capacitor plugins
- Update Capacitor version
- Modify native iOS settings

For regular web code changes, just `build` + `sync` + run in Xcode.

---

## 📊 Database Schema

### User Table
```prisma
model User {
  id                   String    @id @default(uuid())
  email                String    @unique
  password             String
  name                 String
  location             String?
  emailVerified        Boolean   @default(false)
  verificationToken    String?
  verificationExpires  DateTime?
  plants               Plant[]
  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt
}
```

### Plant Table
```prisma
model Plant {
  id                String         @id @default(uuid())
  name              String
  type              String
  potSize           String
  location          String
  lightLevel        String
  notes             String?
  imageUrl          String?
  wateringFrequency Int
  nextWateringDate  DateTime
  userId            String
  user              User           @relation(fields: [userId], references: [id])
  wateringLogs      WateringLog[]
  healthChecks      HealthCheck[]
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt
}
```

### WateringLog Table
```prisma
model WateringLog {
  id        String   @id @default(uuid())
  plantId   String
  plant     Plant    @relation(fields: [plantId], references: [id])
  wateredAt DateTime @default(now())
}
```

### HealthCheck Table
```prisma
model HealthCheck {
  id          String   @id @default(uuid())
  plantId     String
  plant       Plant    @relation(fields: [plantId], references: [id])
  status      String
  issues      String[]
  recommendations String[]
  imageUrl    String?
  analyzedAt  DateTime @default(now())
}
```

### PlantCareTip Table
```prisma
model PlantCareTip {
  id          String   @id @default(uuid())
  plantType   String
  title       String
  description String
  category    String
  season      String?
  createdAt   DateTime @default(now())
}
```

---

## 🚀 Testing Checklist

### Before iOS Build
- [ ] All features work in production web app
- [ ] Email verification working
- [ ] Image uploads working (Cloudinary)
- [ ] Weather API working
- [ ] AI health analysis working
- [ ] Dark mode toggling works
- [ ] Authentication persists across page refreshes
- [ ] CORS allows production frontend domain

### After iOS Build
- [ ] App launches on iPhone
- [ ] Can create account and verify email
- [ ] Can login and stay logged in
- [ ] Can add plants with photos (camera/library access)
- [ ] Watering system works
- [ ] Health analysis works
- [ ] Weather displays correctly
- [ ] Dark mode toggle works
- [ ] App doesn't crash when backgrounded
- [ ] All navigation works
- [ ] Data persists after closing app

---

## 📝 Additional Notes

### Known Limitations

1. **Email Verification (Resend Free Tier):**
   - Can only send to the email address registered with Resend
   - For production, need to verify a domain or upgrade plan
   - Currently: anthonygatte@gmail.com

2. **Image Upload Size:**
   - Cloudinary free tier has limits
   - Frontend limits file uploads to 10MB

3. **Weather API (OpenWeatherMap Free Tier):**
   - 1000 calls/day limit
   - 60 calls/minute limit
   - Sufficient for personal use

4. **Claude API:**
   - Cost per health analysis call
   - Monitor usage in Anthropic console

### Performance Considerations

- **Production Build:** Always run `npm run build` before syncing to iOS
- **Image Optimization:** Cloudinary automatically optimizes images
- **Caching:** React Router caches pages for better performance
- **Database:** PostgreSQL indexes on userId and email for fast queries

### Future Enhancements (Ideas)

- [ ] Push notifications for watering reminders
- [ ] Share plants with friends/family
- [ ] Plant growth photo timeline
- [ ] Export watering history as PDF
- [ ] Integration with smart home devices
- [ ] Offline mode with data sync
- [ ] Multiple plant photos per plant
- [ ] Social features (plant community)
- [ ] Barcode scanner for plant identification

---

## 🆘 Getting Help

If you encounter issues:

1. **Check Railway Logs:**
   - Railway Dashboard → Service → Deployments → View Logs

2. **Check Browser Console:**
   - F12 → Console tab

3. **Check Network Requests:**
   - F12 → Network tab → Filter by "api"

4. **Check Xcode Console** (for iOS issues):
   - Bottom panel in Xcode when app is running

5. **Common Error Messages:**
   - "CORS error" → Check FRONTEND_URL in backend variables
   - "Invalid credentials" → Check password meets requirements
   - "Failed to create plant" → Check Cloudinary API keys
   - "Database error" → Check DATABASE_URL is set correctly

---

## ✅ Quick Reference Commands

### Local Development
```bash
# Backend
cd F:\plant-care-app\backend
npm install
npm run dev

# Frontend
cd F:\plant-care-app\frontend
npm install
npm run dev
```

### Git Workflow
```bash
git add .
git commit -m "Your message"
git push origin main
```

### iOS Build (Mac)
```bash
cd plant-care-app/frontend
npm run build
npx cap sync
npx cap open ios
# Then build in Xcode
```

### Database Migrations (if schema changes)
```bash
cd F:\plant-care-app\backend
npx prisma migrate dev --name your_migration_name
git add .
git commit -m "Database migration: your_migration_name"
git push origin main
```

---

## 🎯 Current State Summary

**✅ COMPLETED:**
- Full-stack web application
- Production deployment on Railway
- User authentication with email verification
- Plant management system
- AI health analysis
- Weather integration
- Plant care tips database
- Dark mode throughout
- Comprehensive input validation
- iOS Capacitor setup (ready for Mac)

**🔄 IN PROGRESS:**
- iOS app build and testing (requires Mac)

**📋 TODO:**
- Build iOS app in Xcode
- Test on physical iPhone
- Submit to App Store (optional)

---

**Last Updated:** December 16, 2025
**Project Start Date:** December 2025
**Developer:** Anthony Gatte
**GitHub:** https://github.com/agatte/plant-care-app

---

## 🎉 Congratulations!

You've built a complete, production-ready plant care application with:
- Modern React frontend
- RESTful API backend
- Cloud database
- AI integration
- Email verification
- Image uploads
- Weather integration
- Mobile-ready with Capacitor

The app is fully deployed and accessible at:
**https://outstanding-commitment-production.up.railway.app**

When you're ready to build for iOS, just follow the "Next Steps for iOS" section on your Mac!

Happy plant caring! 🌱
