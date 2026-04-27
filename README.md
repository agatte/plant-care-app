# 🌱 Plant Care Dashboard

A modern, full-stack web application for managing your houseplants with AI-powered health analysis, smart watering schedules, push notifications, weather integration, and a plant recommendation quiz.

## Features

- 🔐 **User Authentication** - Secure signup/login with JWT and email verification
- 📱 **Dashboard** - Visual overview of all your plants with search, filter, and sort
- 🌿 **Plant Management** - Add, edit, and track your plants with a 4-step guided wizard
- 🧭 **Plant Recommendation Quiz** - 6-step guided quiz to find your ideal plants based on experience, space, light, goals (sleep, focus, air quality, etc.) with AI-personalized blurbs
- 🤖 **AI Health Analysis** - Upload photos to get AI-powered health insights using Claude
- 💧 **Smart Watering Schedule** - Automatic watering recommendations based on:
  - Plant type, pot size, location in house, light levels, season
- 🔔 **Push Notifications** - Browser push notifications for watering reminders
- 📧 **Email Notifications** - Daily/weekly email summaries (configurable)
- 🌤️ **Weather Integration** - Current weather display based on your location
- 📊 **Statistics & Achievements** - Streaks, success rates, badges, and leaderboards
- 🌙 **Dark Mode** - Dark mode default with warm cream light theme toggle
- 📸 **Plant Photos** - Store photos with Cloudinary (auto-optimized to 800px); portrait-friendly 4:5 aspect ratio cards with blurred background fill on detail hero
- 🎨 **Organic Biophilic Design** - Lora + Raleway typography, earth-tone light mode, forest-green dark mode
- 📅 **Watering History** - Full watering log with delete support
- 🏥 **Health History** - Track plant health over time with AI analysis records

## Tech Stack

### Frontend
- React 18 + Vite 5
- Tailwind CSS 3.3
- React Router v6
- Axios (with JWT interceptors)
- Lucide React for icons
- Lora (serif headings) + Raleway (sans body) typography
- Capacitor 3.9 (iOS mobile)

### Backend
- Node.js + Express 4.18
- PostgreSQL + Prisma ORM 5.7
- JWT authentication + bcryptjs
- Cloudinary (image storage)
- Anthropic Claude Sonnet 4 (AI health analysis)
- Resend (email service)
- OpenWeatherMap API
- Web-push (push notifications)

## Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL (v14 or higher)

You'll also need accounts for:
- [Cloudinary](https://cloudinary.com/) (free tier available)
- [Anthropic API](https://console.anthropic.com/) (for Claude AI)
- [Resend](https://resend.com/) (for email notifications)
- [OpenWeatherMap](https://openweathermap.org/api) (free tier available)

## Getting Started

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd plant-care-app
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/plantcare?schema=public"

# JWT
JWT_SECRET="your-super-secret-jwt-key-here"

# Cloudinary
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

# Anthropic (Claude AI)
ANTHROPIC_API_KEY="your-anthropic-api-key"

# Resend (email)
RESEND_API_KEY="your-resend-api-key"

# OpenWeatherMap
OPENWEATHER_API_KEY="your-openweather-api-key"

# Web Push (VAPID keys — generate with: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY="your-vapid-public-key"
VAPID_PRIVATE_KEY="your-vapid-private-key"

# Cron job secret (for securing scheduled endpoints)
CRON_SECRET="your-cron-secret"

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"
```

Run database migrations:

```bash
npm run prisma:generate
npm run prisma:migrate
```

Start the backend server:

```bash
npm run dev
```

The backend should now be running on `http://localhost:5000`

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env.local` file in the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend should now be running on `http://localhost:3000`

### 4. Access the Application

Open your browser and navigate to `http://localhost:3000`

1. Create an account (Register page)
2. Verify your email
3. Add your first plant!

## Database Setup

### Using Local PostgreSQL

1. Install PostgreSQL on your system
2. Create a new database:
```sql
CREATE DATABASE plantcare;
```
3. Update the `DATABASE_URL` in your `.env` file

### Using Free Hosted PostgreSQL

#### Option 1: Railway
1. Go to [Railway.app](https://railway.app/)
2. Create a new project
3. Add a PostgreSQL database
4. Copy the connection string to your `.env` file

#### Option 2: Supabase
1. Go to [Supabase](https://supabase.com/)
2. Create a new project
3. Go to Project Settings → Database
4. Copy the connection string to your `.env` file

## Deployment

### Backend Deployment (Railway)

Railway auto-deploys on push to `main`. Root directory is set to `/` (repo root).
The `railway.json` at repo root configures the build and start commands.

```bash
# Build: installs backend + frontend deps, builds frontend
# Start: cd backend && npm run start:prod (prisma generate + migrate + start)
```

The backend also serves the frontend as static files (fallback).
Add all backend environment variables in the Railway dashboard.

- **Backend URL**: https://plant-care-app-production-c265.up.railway.app
- **Health check**: https://plant-care-app-production-c265.up.railway.app/health

### Frontend Deployment (Vercel)

Vercel auto-deploys on push to `main`. Connected to the GitHub repo with root directory `frontend`.

1. Go to [Vercel](https://vercel.com/) → Import `agatte/plant-care-app`
2. Set root directory to `frontend`, framework preset to Vite
3. Set environment variable `VITE_API_URL` to your Railway backend URL
4. Deploy!

- **Frontend URL**: https://plant-care-app-gamma.vercel.app

## API Endpoints

### Authentication (`/api/auth/`)
- `POST /register` - Register new user
- `POST /login` - Login user
- `POST /verify-email` - Verify email with token
- `POST /resend-verification` - Resend verification email (protected)
- `GET /profile` - Get user profile (protected)
- `PUT /profile` - Update user profile (protected)
- `PUT /notification-settings` - Update notification preferences (protected)

### Plants (`/api/plants/`) — all protected
- `GET /` - Get all user's plants
- `GET /:id` - Get specific plant
- `POST /` - Create new plant
- `PUT /:id` - Update plant details
- `PUT /:id/photo` - Update plant photo
- `DELETE /:id` - Delete plant
- `POST /:id/water` - Log watering
- `DELETE /:id/watering/:logId` - Delete watering log entry
- `POST /:id/analyze` - AI health analysis (response may include `suggestedWateringFrequencyDays`)
- `POST /:id/apply-watering-suggestion` - Apply an AI-suggested base watering frequency

### Recommendations (`/api/recommendations/`)
- `POST /recommend` - Get personalized plant recommendations from quiz answers

### Weather (`/api/weather/`) — all protected
- `GET /` - Get current weather for user's location

### Notifications (`/api/notifications/`) — all protected
- `POST /subscribe` - Subscribe to push notifications
- `POST /unsubscribe` - Unsubscribe from push notifications
- `POST /test` - Send a test push notification
- `GET /subscriptions` - Get user's push subscriptions

### Cron (`/api/cron/`) — secured with CRON_SECRET header
- `POST /send-watering-reminders` - Trigger daily watering reminder emails
- `POST /send-weekly-summaries` - Trigger weekly summary emails
- `POST /test-email` - Test email sending

### Health
- `GET /health` - API health check

## Project Structure

```
plant-care-app/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma              # 5 models: User, Plant, WateringLog, HealthCheck, PushSubscription
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js            # Prisma client singleton
│   │   │   └── cloudinary.js          # Cloudinary configuration
│   │   ├── controllers/
│   │   │   ├── authController.js      # Auth logic + email verification
│   │   │   ├── plantController.js     # Plant CRUD, watering, health analysis
│   │   │   ├── recommendationController.js # Quiz scoring + AI blurb generation
│   │   │   └── weatherController.js   # Weather data retrieval
│   │   ├── middleware/
│   │   │   └── auth.js                # JWT verification middleware
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── plantRoutes.js
│   │   │   ├── weatherRoutes.js
│   │   │   ├── recommendationRoutes.js
│   │   │   ├── notificationRoutes.js
│   │   │   └── cronRoutes.js
│   │   ├── services/
│   │   │   ├── aiService.js           # Claude AI integration
│   │   │   ├── emailService.js        # Resend email sending
│   │   │   └── weatherService.js      # OpenWeatherMap integration
│   │   ├── utils/
│   │   │   └── emailTemplates.js      # HTML email templates
│   │   ├── data/
│   │   │   └── recommendationPlants.js # 41-plant database for quiz recommendations
│   │   └── server.js                  # Express app entry (port 5000)
│   ├── package.json
│   └── .env
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── PlantCard.jsx              # Plant display card
    │   │   ├── PlantRecommendationCard.jsx  # Quiz recommendation result card
    │   │   ├── WeatherWidget.jsx          # Weather display
    │   │   ├── PlantStatistics.jsx        # Per-plant statistics
    │   │   ├── EnhancedStatistics.jsx     # Dashboard-wide stats & achievements
    │   │   ├── EmailVerificationBanner.jsx
    │   │   ├── LightMeter.jsx             # Camera-based light measurement
    │   │   ├── NotificationSettings.jsx
    │   │   ├── NotificationSettingsModal.jsx
    │   │   └── PrivateRoute.jsx           # Auth route guard
    │   ├── context/
    │   │   ├── AuthContext.jsx            # Global auth state
    │   │   └── ThemeContext.jsx           # Dark mode state
    │   ├── pages/
    │   │   ├── Dashboard.jsx              # Main dashboard with search/filter
    │   │   ├── AddPlant.jsx               # 4-step add plant wizard
    │   │   ├── EditPlant.jsx              # Edit plant details
    │   │   ├── FindPlant.jsx               # 6-step plant recommendation quiz
    │   │   ├── PlantDetail.jsx            # Plant details, health & watering history
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   └── VerifyEmail.jsx
    │   ├── utils/
    │   │   ├── api.js                     # Axios instance with JWT interceptors
    │   │   ├── version.js                 # App version + cache busting
    │   │   ├── notificationService.js     # Push notification service
    │   │   ├── lightMeterService.js       # Camera brightness analysis
    │   │   └── plantCareTips.js           # Care tips data
    │   ├── App.jsx                        # Router + context providers
    │   └── main.jsx                       # React entry point
    ├── public/
    │   └── service-worker.js              # PWA caching + push event handling
    ├── ios/                               # Capacitor iOS project
    ├── package.json
    └── vite.config.js
```

## Features Walkthrough

### Finding Your Ideal Plant
1. Click "Find a Plant" from dashboard
2. Complete the 6-step quiz:
   - Step 1: Your experience level (beginner, some, expert)
   - Step 2: Pets or children at home (safety filters)
   - Step 3: Maintenance preference (low, moderate, high)
   - Step 4: Available light conditions
   - Step 5: Space type (desk, floor, hanging)
   - Step 6: Goals — what benefits matter most (air purification, better sleep, stress relief, focus, fragrance, dramatic look)
3. Get your top 5 personalized plant matches with AI-generated blurbs
4. Add any recommendation directly to your collection

### Adding a Plant
1. Click "Add Plant" from dashboard
2. Follow the 4-step guided flow:
   - Step 1: Name and plant type
   - Step 2: Pot size and location
   - Step 3: Light level (use the built-in light meter to measure)
   - Step 4: Photo and notes (optional)
3. AI automatically calculates watering schedule

### Watering Plants
1. View plants needing water on dashboard
2. Click "Mark as Watered" on any plant card
3. Next watering date automatically updates

### Health Analysis
1. Open a plant's detail page
2. Click "Analyze Health"
3. Upload a photo of your plant
4. Get AI-powered insights on:
   - Overall health status (Healthy / Needs Attention / Critical)
   - Specific issues detected
   - Actionable recommendations
   - Optional watering-frequency suggestion when there's clear evidence of over/underwatering — one-click "Apply this schedule" sets the new base while weather and light still adjust on top
5. Click any past check in the "Recent Health Checks" section to open a detail modal with the full photo, all issues, and all recommendations

### Notifications
1. Enable push notifications from the dashboard settings
2. Configure email notification frequency (daily/weekly) and time
3. Receive watering reminders via browser push or email

### Statistics
1. Toggle the statistics panel from the dashboard header
2. View streaks, success rates, and achievements
3. Track per-plant consistency from the plant detail page

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check your `DATABASE_URL` is correct
- Run `npm run prisma:migrate` if tables are missing

### Image Upload Failures
- Verify Cloudinary credentials
- Check file size (max 10MB)
- Ensure file format is supported (JPG, PNG)

### AI Analysis Not Working
- Verify your Anthropic API key is valid
- Check you have API credits
- Ensure the image is clear and shows the plant

### Push Notifications Not Working
- Check VAPID keys are set correctly in `.env`
- Ensure browser permissions are granted
- Use `POST /api/notifications/test` to debug

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: Change port in `vite.config.js`

## Future Enhancements

- 📈 Growth tracking with photo timeline
- 🔍 Plant identification from photos
- 🌡️ Temperature and humidity tracking
- 🌍 Community plant sharing
- 📤 Data export (CSV/PDF)
- 🔑 OAuth login (Google, Apple)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

---

Happy planting! 🌱
