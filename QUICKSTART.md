# Quick Start Guide

Get your Plant Care Dashboard running locally in 10 minutes!

## Prerequisites

Install these first:
- [Node.js](https://nodejs.org/) (v18+)
- [PostgreSQL](https://www.postgresql.org/download/) (v14+)

## Setup Steps

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in new terminal)
cd frontend
npm install
```

### 2. Setup Environment Variables

**Backend** (`backend/.env`):
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/plantcare"
JWT_SECRET="my-super-secret-jwt-key-change-this-in-production"
CLOUDINARY_CLOUD_NAME="your-cloudinary-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
ANTHROPIC_API_KEY="your-anthropic-api-key"
PORT=5000
FRONTEND_URL="http://localhost:3000"
```

**Frontend** (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Setup Database

```bash
cd backend

# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

### 4. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 5. Open Application

Navigate to: http://localhost:3000

## Get API Keys

### Cloudinary (Free)
1. Go to https://cloudinary.com/users/register/free
2. Sign up for free account
3. Get keys from dashboard → Settings → API Keys

### Anthropic (Paid - $5 free credit)
1. Go to https://console.anthropic.com/
2. Create account
3. Get API key from Settings → API Keys
4. Add $5 credit to start

## First Steps

1. **Register** - Create your account
2. **Add Plant** - Click "Add Plant" and follow the wizard
3. **Water** - Mark a plant as watered
4. **Analyze** - Upload a plant photo for AI health analysis

## Common Issues

### "Port 5000 already in use"
- Change `PORT` in `backend/.env` to another port (e.g., 5001)
- Update `VITE_API_URL` in `frontend/.env` accordingly

### Database connection error
```bash
# Create database manually
psql -U postgres
CREATE DATABASE plantcare;
\q

# Then run migrations again
cd backend
npm run prisma:migrate
```

### "Module not found" errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Useful Commands

### Backend
```bash
npm run dev              # Start development server
npm run prisma:studio    # Open database GUI
npm run prisma:migrate   # Run new migrations
```

### Frontend
```bash
npm run dev              # Start development server
npm run build            # Build for production
npm run preview          # Preview production build
```

## Next Steps

- Read the full [README.md](README.md) for detailed information
- Check [DEPLOYMENT.md](DEPLOYMENT.md) to deploy to production
- Explore the code and customize to your needs!

---

Need help? Open an issue on GitHub!
