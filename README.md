# 🌱 Plant Care Dashboard

A modern, full-stack web application for managing your houseplants with AI-powered health analysis and smart watering schedules.

## Features

- 🔐 **User Authentication** - Secure signup/login with JWT
- 📱 **Dashboard** - Visual overview of all your plants
- 🌿 **Plant Management** - Add, edit, and track your plants
- 🤖 **AI Health Analysis** - Upload photos to get AI-powered health insights using Claude
- 💧 **Smart Watering Schedule** - Automatic watering recommendations based on:
  - Plant type
  - Pot size
  - Location in house
  - Light levels
  - Season
- 📸 **Plant Photos** - Store highlight photos for each plant
- 📊 **Health History** - Track plant health over time
- 📅 **Watering History** - Log and view watering records

## Tech Stack

### Frontend
- React 18 with Vite
- Tailwind CSS for styling
- React Router for navigation
- Axios for API calls
- Lucide React for icons

### Backend
- Node.js with Express
- PostgreSQL database
- Prisma ORM
- JWT authentication
- Cloudinary for image storage
- Claude AI API for health analysis

## Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL (v14 or higher)

You'll also need accounts for:
- [Cloudinary](https://cloudinary.com/) (free tier available)
- [Anthropic API](https://console.anthropic.com/) (for Claude AI)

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
# Database - Use your PostgreSQL connection string
DATABASE_URL="postgresql://username:password@localhost:5432/plantcare?schema=public"

# JWT Secret - Generate a random string
JWT_SECRET="your-super-secret-jwt-key-here"

# Cloudinary - Get from https://cloudinary.com/console
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

# Anthropic API - Get from https://console.anthropic.com/
ANTHROPIC_API_KEY="your-anthropic-api-key"

# Server
PORT=5000
NODE_ENV=development

# Frontend URL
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

Create a `.env` file in the frontend directory (optional):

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
2. Log in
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

### Backend Deployment (Render)

1. Create a new Web Service on [Render](https://render.com/)
2. Connect your GitHub repository
3. Set build command: `cd backend && npm install && npx prisma generate`
4. Set start command: `cd backend && npm start`
5. Add environment variables from your `.env` file
6. Deploy!

### Frontend Deployment (Vercel)

1. Install Vercel CLI: `npm i -g vercel`
2. Navigate to frontend directory: `cd frontend`
3. Run: `vercel`
4. Follow the prompts
5. Set environment variable `VITE_API_URL` to your backend URL
6. Deploy!

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (protected)
- `PUT /api/auth/profile` - Update user profile (protected)

### Plants
- `GET /api/plants` - Get all user's plants (protected)
- `GET /api/plants/:id` - Get specific plant (protected)
- `POST /api/plants` - Create new plant (protected)
- `PUT /api/plants/:id` - Update plant (protected)
- `DELETE /api/plants/:id` - Delete plant (protected)
- `POST /api/plants/:id/water` - Mark plant as watered (protected)
- `POST /api/plants/:id/analyze` - Analyze plant health with AI (protected)

## Project Structure

```
plant-care-app/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Database schema
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js        # Prisma client
│   │   │   └── cloudinary.js      # Cloudinary config
│   │   ├── controllers/
│   │   │   ├── authController.js  # Auth logic
│   │   │   └── plantController.js # Plant CRUD & watering
│   │   ├── middleware/
│   │   │   └── auth.js            # JWT verification
│   │   ├── routes/
│   │   │   ├── authRoutes.js      # Auth endpoints
│   │   │   └── plantRoutes.js     # Plant endpoints
│   │   ├── services/
│   │   │   └── aiService.js       # Claude AI integration
│   │   └── server.js              # Express app
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── PlantCard.jsx      # Plant display card
│   │   │   └── PrivateRoute.jsx   # Auth protection
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.jsx          # Login page
│   │   │   ├── Register.jsx       # Registration page
│   │   │   ├── Dashboard.jsx      # Main dashboard
│   │   │   ├── AddPlant.jsx       # Add plant wizard
│   │   │   └── PlantDetail.jsx    # Plant details & health
│   │   ├── utils/
│   │   │   └── api.js             # Axios instance
│   │   ├── App.jsx                # Main app component
│   │   ├── main.jsx               # React entry point
│   │   └── index.css              # Tailwind CSS
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## Features Walkthrough

### Adding a Plant
1. Click "Add Plant" from dashboard
2. Follow the 4-step guided flow:
   - Step 1: Name and plant type
   - Step 2: Pot size and location
   - Step 3: Light level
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
   - Overall health status
   - Specific issues detected
   - Actionable recommendations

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
- Ensure image is clear and shows the plant

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: Change port in `vite.config.js`

## Future Enhancements

- 📱 React Native mobile app
- 🔔 Push notifications for watering reminders
- 🌍 Community plant sharing
- 📈 Advanced analytics and growth tracking
- 🗓️ Calendar integration
- 🏷️ Plant tagging system
- 🔍 Plant identification from photos
- 🌡️ Temperature and humidity tracking
- 💬 Plant care tips and community forums

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

## Support

For issues or questions, please open an issue on GitHub or contact [your-email@example.com]

---

Happy planting! 🌱
