# TrainGenie

TrainGenie is now a full-stack fitness tracker with:

- React frontend
- Express backend
- SQLite database
- JWT auth
- Workout logging
- Meal and macro logging
- Weight progress tracking
- Gemini chat proxy

## Stack

- Frontend: React, React Router, Tailwind classes
- Backend: Express, bcryptjs, jsonwebtoken
- Database: SQLite
- AI: Gemini via server-side proxy
- Nutrition search: Nutritionix via server-side proxy

## Project Structure

- `src/` frontend app
- `server/index.js` backend API
- `server/db.js` SQLite initialization
- `server/data/traingenie.db` generated local database file

## Environment Setup

1. Copy `.env.example` to `.env`
2. Fill in your keys:

```env
SERVER_PORT=5001
JWT_SECRET=your-secret
GEMINI_API_KEY=your-gemini-key
NUTRITIONIX_APP_ID=your-nutritionix-id
NUTRITIONIX_APP_KEY=your-nutritionix-key
```

## Install

```bash
npm install
```

## Run

Start the backend:

```bash
npm run server
```

Start the frontend in another terminal:

```bash
npm start
```

Frontend runs on `http://localhost:3000`.
Backend runs on `http://localhost:5001`.

If React says port `3000` is busy, it may choose another frontend port such as `3001`.

## API Summary

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/workouts`
- `POST /api/workouts`
- `DELETE /api/workouts/:id`
- `GET /api/meals?date=YYYY-MM-DD`
- `POST /api/meals`
- `DELETE /api/meals/:id`
- `GET /api/progress/weights`
- `POST /api/progress/weights`
- `DELETE /api/progress/weights/:id`
- `GET /api/nutrition/search?query=...`
- `POST /api/nutrition/details`
- `POST /api/ai/chat`

## Demo Flow

1. Sign up a user
2. Log a workout
3. Log meals for the day
4. Add weight entries on the progress page
5. Use the AI coach after adding your Gemini key

## Notes

- Authentication is designed for local/demo use and stores the JWT in browser storage.
- Nutrition and AI features require valid API keys in the backend `.env`.
- SQLite is the fastest local database option for deadline-friendly setup and demoing.
