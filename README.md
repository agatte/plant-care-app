# 🌱 Plant Care Dashboard

Plant Care tracks watering, soil observations and photos for each pot. A check date is a prompt to inspect the plant. Only a confirmed watering changes its watering history.

## Features

- **Garden overview** shows due checks separately from the latest health assessment. A plant with no assessment appears as unchecked.
- **Check dates** use plant type, season, pot size, potting mix and light, or a saved base interval. Open **Why this date?** to see what changed the estimate.
- **Soil moisture** records touch checks, 1–10 meter values and sensor percentages entered by hand. Keep depth, time, notes and optional room conditions with each observation.
- **Weather** uses the garden city for daytime cloud forecasts. Window and outdoor plants can respond to changes in daylight. Only balcony and patio pots use outdoor temperature and humidity.
- **Watering history** supports older dates, same-day duplicate detection, a weekly chart and the average gap between confirmed dates.
- **Photos** use Cloudinary for the main image, growth timeline and saved health images. Optional OpenAI analysis can suggest a check interval for review.
- **Plant finder** ranks a local catalog using six answers. Signed-in users may also see explanations from OpenAI. Catalog guidance is labeled separately.
- **Dashboard reminders** are opt-in on this device. The app checks for due pots when loading the dashboard. Email routes require a separate trigger.

## Local sample garden

With Node 24, the frontend, backend and `tools/local-preview` dependencies installed and the Prisma client generated, run `node tools/local-preview/start.mjs` from the repository root. Open the printed loopback address. Use only fictional examples. Each launch starts with four plants in memory. Choose **Phone view** to try the layout at 320, 375 and 430 pixels. Use **Change garden city** to switch between **Clear** and **Overcast**. Compare the window plant and the one with a lamp. Sample JPEG, PNG, WebP and GIF uploads stay in memory for this session. Run `node tools/local-preview/start.mjs --check` for an isolated build, database and recovery check. It simulates external services.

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
- OpenAI Responses API with [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) by default (optional)
- Brevo (email service)
- OpenWeatherMap API
- Web-push (existing subscription and test endpoints)

## Prerequisites

For a persistent development database, use Node.js 24, npm and a separate local PostgreSQL database. The local sample garden uses PGlite in memory.

Configure only the providers you want to exercise. [Cloudinary](https://cloudinary.com/) stores photos. [OpenAI](https://developers.openai.com/api/docs/quickstart) provides optional analysis and quiz explanations. [Brevo](https://www.brevo.com/) handles email. [OpenWeather](https://openweathermap.org/api/current) supplies outdoor conditions and daylight hours. The same key requests the [three-hour forecast](https://openweathermap.org/api/forecast5) for daytime cloud cover. Leave missing provider keys empty.

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/agatte/plant-care-app.git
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

# Optional integrations
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
OPENAI_API_KEY=""
OPENAI_MODEL="gpt-6.1-terra"
BREVO_API_KEY=""
OPENWEATHER_API_KEY=""
VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
CRON_SECRET=""

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"
```

Check that `DATABASE_URL` points to an isolated local database before running these commands. The development server adjusts schedules after startup.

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
VITE_API_URL=http://localhost:5000
```

Start the frontend development server:

```bash
npm run dev
```

The frontend should now be running on `http://localhost:3000`

### 4. Access the Application

Open your browser and navigate to `http://localhost:3000`

1. Create an account (Register page)
2. Verify your email if the email service is configured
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

Railway watches `main` from the repository root. A push can deploy the app
and run database migrations. Use the [saved service settings](DEPLOYMENT.md#step-2-backend-deployment-railway)
for builds and startup. Railway retires legacy JSON configuration on January 1, 2027.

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
- `GET /verify-email` - Verify email with a token query parameter
- `POST /resend-verification` - Resend verification email (protected)
- `GET /profile` - Get user profile (protected)
- `PUT /profile` - Update user profile (protected)
- `PUT /notification-settings` - Update notification preferences (protected)

### Plants (`/api/plants/`) — all protected
- `GET /` - Get all user's plants
- `GET /:id` - Get specific plant
- `POST /` - Create new plant
- `PUT /:id` - Update plant details. Set `wateringOverrideDays` to 1–90 or null for automatic timing.
- `PUT /:id/photo` - Update plant photo
- `DELETE /:id` - Delete plant
- `POST /:id/water` - Log a watering. Accepts `wateredAt` as an Eastern calendar date or a timestamp with offset. A repeat day returns `alreadyLogged` and keeps the original time.
- `POST /:id/moisture` - Save an observation. The plant detail returns `moistureReadings` newest first. The list omits the readings.
- `DELETE /:id/watering/:logId` - Delete watering log entry
- `POST /:id/analyze` - AI health analysis (response may include `suggestedWateringFrequencyDays`)
- `POST /:id/apply-watering-suggestion` - Accept a suggested base check interval

### Recommendations (`/api/recommendations/`)
- `POST /recommend` - Get ranked matches. Guest requests only use catalog guidance.

### Weather (`/api/weather/`) — all protected
- `GET /` - Get current weather, sunrise, sunset, day length and available daytime cloud forecast for the saved garden city

### Notifications (`/api/notifications/`) — all protected
- `POST /subscribe` - Subscribe to push notifications
- `POST /unsubscribe` - Unsubscribe from push notifications
- `POST /test` - Send a test push notification
- `GET /subscriptions` - Get user's push subscriptions

### Cron (`/api/cron/`) — expects `x-cron-secret` matching `CRON_SECRET`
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
│   │   │   ├── aiService.js           # OpenAI photo analysis and quiz explanations
│   │   │   ├── emailService.js        # Brevo email delivery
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
    │   │   ├── notificationService.js     # Dashboard reminders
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
3. Review up to five matches. With OpenAI configured, signed-in requests send the six answers and top catalog matches to OpenAI for explanations. Guests and failed requests receive catalog guidance. The model cannot change the ranking.
4. Add any recommendation directly to your collection

### Adding a Plant
1. Click "Add Plant" from dashboard
2. Follow the 4-step guided flow:
   - Step 1: Name and plant type
   - Step 2: Pot size and location
   - Step 3: Usual brightness at the leaves. Optionally add a light source, lamp hours and potting mix. A camera can estimate brightness after the plant is added.
   - Step 4: Photo and notes (optional)
3. Check the pot or log a date you know. The app leaves the last watering unknown until you record one.

### Watering and soil checks

1. Open a plant to see its next check, last confirmed watering and reason for the estimate. Set the garden city on the dashboard to include daylight forecasts and outdoor weather.
2. Choose **Log reading** to record one spot. Select **Dry**, **Damp** or **Wet** for a touch check. A meter or sensor needs its raw number. A condition is optional for those instruments. Zero inches means the surface. Blank depth means unknown.
3. Enter the observation time on the device's clock or leave it blank for now. The history uses Eastern time. Compare readings at the same depth and on the same scale.
4. If you actually watered, use the droplet on a card for today or **Log a watering** for a known date. An older entry preserves the latest confirmed date.
5. To set a base interval, use **Edit plant**. Clear the interval to use automatic estimates again. The combined weather and room adjustment is limited to two days. Recent soil observations can move the inspection separately.

### Window light and grow lights

Choose the light that reaches the leaves on a typical day. Glass, blinds, overhangs and lamp distance all matter. **Window light** uses a 48-hour forecast of daytime clouds. A mostly cloudy forecast can move a check one day later. Mostly clear skies can move it one day earlier. The cloud reading right now and changes after dark have no effect. Without a forecast, the app skips that adjustment.

Choose **Window + grow light** if both reach the plant. **Grow light only** ignores clouds. Enter scheduled hours per day or leave the field empty. The app has no connection to the timer. At medium brightness or higher, a lamp scheduled for at least eight hours buffers the forecast change and shortens an automatic winter estimate by one day. A known fast-draining or moisture-retentive mix shifts automatic timing by one day earlier or later. A saved base replaces these automatic estimates.

Use **Why this date?** to check the reasoning. The numbers are starting estimates. Compare moisture at a consistent depth and the pot’s weight before watering.

### Health analysis

With photo storage and OpenAI configured, **Analyze Health** sends the chosen image, plant type, growing conditions, days since the last recorded watering, recent soil condition and up to three past health summaries to OpenAI. The app stores a completed result with its photo. **Use this interval** asks for confirmation. A photo cannot measure soil moisture.

Both AI features use the backend's OpenAI API key and request `store: false`. They have no access to personal ChatGPT conversations. [API usage is billed separately](https://help.openai.com/en/articles/8156019). Leave the key empty to disable AI. Watering and soil checks still work.

### Reminders and history

Enable **Dashboard reminders** to request notifications on this device when the dashboard loads. Closed-app reminders are unavailable. Email delivery depends on a configured service and an external trigger. Statistics on plant detail summarize logged waterings over time.

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check your `DATABASE_URL` is correct
- Inspect migration status and recovery options before changing any existing database.

### Image Upload Failures
- Verify Cloudinary credentials
- Check file size (max 10MB)
- Ensure file format is supported (JPG, PNG)

### AI Analysis Not Working
- Check backend OpenAI key configuration, model access and API billing
- Check photo storage and choose a JPEG, PNG or WebP no larger than 3.75 MB
- Ensure the image is clear and shows the plant

### Dashboard reminders

Check site permissions, device settings and the dashboard toggle. The browser checks due pots on dashboard load and suppresses repeat notices for the same pot on the same Eastern day.

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: Change port in `vite.config.js`

## Future Enhancements

- 📈 Compare growth photos side by side
- 🔍 Plant identification from photos
- 🌡️ Automatic sensor import
- 🌍 Community plant sharing
- 📤 Data export (CSV/PDF)
- 🔑 OAuth login (Google, Apple)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

---

Happy planting! 🌱
