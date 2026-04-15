require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const { initializeDatabase } = require("./db");
const { authenticateToken } = require("./middleware/auth");

const PORT = process.env.SERVER_PORT || process.env.PORT || 5001;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.REACT_APP_GEMINI_API_KEY;
const NUTRITIONIX_APP_ID = process.env.NUTRITIONIX_APP_ID || process.env.APP_ID;
const NUTRITIONIX_APP_KEY = process.env.NUTRITIONIX_APP_KEY || process.env.APP_KEY;

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "traingenie-local-secret";
}

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function getTokenFromRequest(req) {
  const authHeader = req.headers.authorization || "";
  return authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
}

function getOptionalUserFromRequest(req) {
  const token = getTokenFromRequest(req);

  if (!token) {
    return null;
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (_error) {
    return null;
  }
}

function formatWorkoutRows(rows) {
  const sessionsMap = new Map();

  rows.forEach((row) => {
    if (!sessionsMap.has(row.session_id)) {
      sessionsMap.set(row.session_id, {
        id: row.session_id,
        name: row.session_name,
        muscleGroup: row.muscle_group,
        sessionDate: row.session_date,
        exercises: [],
      });
    }

    const session = sessionsMap.get(row.session_id);

    if (!row.exercise_id) {
      return;
    }

    let exercise = session.exercises.find((item) => item.id === row.exercise_id);
    if (!exercise) {
      exercise = {
        id: row.exercise_id,
        name: row.exercise_name,
        sets: [],
      };
      session.exercises.push(exercise);
    }

    if (row.set_id) {
      exercise.sets.push({
        id: row.set_id,
        reps: row.reps,
        weight: row.weight,
        type: row.set_type,
      });
    }
  });

  return Array.from(sessionsMap.values());
}

function calculateWorkoutSummary(workouts) {
  const personalRecords = {};
  let totalSessions = workouts.length;
  let totalVolume = 0;

  workouts.forEach((session) => {
    session.exercises.forEach((exercise) => {
      exercise.sets.forEach((set) => {
        totalVolume += Number(set.reps) * Number(set.weight);
        if (
          !personalRecords[exercise.name] ||
          Number(set.weight) > personalRecords[exercise.name]
        ) {
          personalRecords[exercise.name] = Number(set.weight);
        }
      });
    });
  });

  return {
    totalSessions,
    totalVolume: Number(totalVolume.toFixed(1)),
    personalRecords,
  };
}

async function fetchNutritionSearch(query) {
  const response = await fetch(
    `https://trackapi.nutritionix.com/v2/search/instant?query=${encodeURIComponent(query)}`,
    {
      headers: {
        "x-app-id": NUTRITIONIX_APP_ID,
        "x-app-key": NUTRITIONIX_APP_KEY,
      },
    }
  );

  if (!response.ok) {
    const details = await response.text();
    const error = new Error("Nutrition search failed");
    error.status = response.status;
    error.details = details;
    throw error;
  }

  return response.json();
}

async function fetchNutritionDetails(query) {
  const response = await fetch("https://trackapi.nutritionix.com/v2/natural/nutrients", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-app-id": NUTRITIONIX_APP_ID,
      "x-app-key": NUTRITIONIX_APP_KEY,
    },
    body: JSON.stringify({ query }),
  });

  if (!response.ok) {
    const details = await response.text();
    const error = new Error("Nutrition details failed");
    error.status = response.status;
    error.details = details;
    throw error;
  }

  return response.json();
}

function hasNutritionixConfig() {
  return Boolean(NUTRITIONIX_APP_ID && NUTRITIONIX_APP_KEY);
}

function shouldFallbackFromNutritionix(error) {
  return (
    !error ||
    [400, 401, 403, 404, 429, 500, 502, 503].includes(error.status) ||
    /invalid app id\/key/i.test(error.details || "") ||
    /nutrition/i.test(error.message || "")
  );
}

async function searchOpenFoodFacts(query) {
  const response = await fetch(
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      query
    )}&search_simple=1&action=process&json=1&page_size=5`
  );

  if (!response.ok) {
    throw new Error("Open Food Facts search failed");
  }

  const data = await response.json();
  return (data.products || [])
    .filter((product) => product.product_name || product.generic_name)
    .slice(0, 5)
    .map((product) => ({
      food_name: product.product_name || product.generic_name,
    }));
}

function buildOpenFoodFactsFood(product, fallbackName) {
  const nutriments = product.nutriments || {};

  return {
    food_name: product.product_name || product.generic_name || fallbackName,
    serving_qty: 100,
    serving_unit: "g",
    nf_calories: Number(nutriments["energy-kcal_100g"] || 0),
    nf_protein: Number(nutriments.proteins_100g || 0),
    nf_total_carbohydrate: Number(nutriments.carbohydrates_100g || 0),
    nf_total_fat: Number(nutriments.fat_100g || 0),
  };
}

async function fetchOpenFoodFactsDetails(query) {
  const response = await fetch(
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      query
    )}&search_simple=1&action=process&json=1&page_size=1`
  );

  if (!response.ok) {
    throw new Error("Open Food Facts details failed");
  }

  const data = await response.json();
  const product = (data.products || []).find(
    (item) => item.product_name || item.generic_name
  );

  if (!product) {
    throw new Error("No nutrition details found for that food.");
  }

  return buildOpenFoodFactsFood(product, query);
}

function generateCoachFallback(message, context = {}) {
  const lowerMessage = message.toLowerCase();
  const tips = [];

  if (context.totalSessions) {
    tips.push(
      `You have ${context.totalSessions} logged workout sessions, so focus on consistency before making big changes.`
    );
  }

  if (typeof context.latestWeight === "number") {
    tips.push(`Your latest logged weight is ${context.latestWeight} kg.`);
  }

  if (/protein|muscle|gain/.test(lowerMessage)) {
    tips.push(
      "Aim for roughly 1.6 to 2.2 grams of protein per kilogram of body weight and keep progressive overload steady."
    );
  }

  if (/calorie|cut|bulk|fat|lose|gain weight/.test(lowerMessage)) {
    tips.push(
      "Keep calories aligned with your goal: a small surplus for muscle gain or a moderate deficit for fat loss, and track weekly trends instead of single days."
    );
  }

  if (/recovery|sore|sleep|rest/.test(lowerMessage)) {
    tips.push(
      "Recovery matters: sleep 7 to 9 hours, keep rest days, and reduce volume for a week if performance has been dropping."
    );
  }

  if (/plateau|stuck|progress/.test(lowerMessage)) {
    tips.push(
      "If progress feels stuck, review training volume, exercise execution, protein intake, and whether you are repeating the same weights for too long."
    );
  }

  if (!tips.length) {
    tips.push(
      "Stay consistent with workouts, hit your protein target, and compare progress across 2 to 4 weeks instead of day to day."
    );
  }

  return tips.join(" ");
}

const LOCAL_FOOD_LIBRARY = [
  { food_name: "banana", serving_qty: 1, serving_unit: "banana", serving_weight_grams: 118, nf_calories: 105, nf_protein: 1.3, nf_total_carbohydrate: 27, nf_total_fat: 0.4 },
  { food_name: "apple", serving_qty: 1, serving_unit: "apple", serving_weight_grams: 182, nf_calories: 95, nf_protein: 0.5, nf_total_carbohydrate: 25, nf_total_fat: 0.3 },
  { food_name: "oats", serving_qty: 100, serving_unit: "g", nf_calories: 389, nf_protein: 16.9, nf_total_carbohydrate: 66.3, nf_total_fat: 6.9 },
  { food_name: "rice cooked", serving_qty: 100, serving_unit: "g", nf_calories: 130, nf_protein: 2.7, nf_total_carbohydrate: 28.2, nf_total_fat: 0.3 },
  { food_name: "chicken breast", serving_qty: 100, serving_unit: "g", nf_calories: 165, nf_protein: 31, nf_total_carbohydrate: 0, nf_total_fat: 3.6 },
  { food_name: "egg", serving_qty: 1, serving_unit: "egg", serving_weight_grams: 50, nf_calories: 78, nf_protein: 6.3, nf_total_carbohydrate: 0.6, nf_total_fat: 5.3 },
  { food_name: "roti", serving_qty: 1, serving_unit: "roti", serving_weight_grams: 80, nf_calories: 90, nf_protein: 3, nf_total_carbohydrate: 18, nf_total_fat: 1.5 },
  { food_name: "paneer", serving_qty: 100, serving_unit: "g", nf_calories: 265, nf_protein: 18.3, nf_total_carbohydrate: 1.2, nf_total_fat: 20.8 },
  { food_name: "milk", serving_qty: 100, serving_unit: "ml", nf_calories: 61, nf_protein: 3.2, nf_total_carbohydrate: 4.8, nf_total_fat: 3.3 },
  { food_name: "curd", serving_qty: 100, serving_unit: "g", nf_calories: 98, nf_protein: 11, nf_total_carbohydrate: 3.4, nf_total_fat: 4.3 },
  { food_name: "dal", serving_qty: 100, serving_unit: "g", nf_calories: 116, nf_protein: 9, nf_total_carbohydrate: 20, nf_total_fat: 0.4 },
  { food_name: "bread", serving_qty: 1, serving_unit: "slice", serving_weight_grams: 30, nf_calories: 80, nf_protein: 3, nf_total_carbohydrate: 15, nf_total_fat: 1 },
  { food_name: "peanut butter", serving_qty: 100, serving_unit: "g", nf_calories: 588, nf_protein: 25, nf_total_carbohydrate: 20, nf_total_fat: 50 },
  { food_name: "whey protein", serving_qty: 1, serving_unit: "scoop", serving_weight_grams: 30, nf_calories: 120, nf_protein: 24, nf_total_carbohydrate: 3, nf_total_fat: 1.5 },
  { food_name: "potato", serving_qty: 100, serving_unit: "g", nf_calories: 77, nf_protein: 2, nf_total_carbohydrate: 17, nf_total_fat: 0.1 },
  { food_name: "almonds", serving_qty: 100, serving_unit: "g", nf_calories: 579, nf_protein: 21.2, nf_total_carbohydrate: 21.6, nf_total_fat: 49.9 },
  { food_name: "chicken curry", serving_qty: 100, serving_unit: "g", nf_calories: 180, nf_protein: 15, nf_total_carbohydrate: 6, nf_total_fat: 10 },
  { food_name: "idli", serving_qty: 1, serving_unit: "idli", serving_weight_grams: 39, nf_calories: 58, nf_protein: 2, nf_total_carbohydrate: 12, nf_total_fat: 0.3 },
  { food_name: "dosa", serving_qty: 1, serving_unit: "dosa", serving_weight_grams: 100, nf_calories: 133, nf_protein: 3.7, nf_total_carbohydrate: 18, nf_total_fat: 5.4 },
  { food_name: "protein shake", serving_qty: 1, serving_unit: "shake", serving_weight_grams: 300, nf_calories: 180, nf_protein: 25, nf_total_carbohydrate: 12, nf_total_fat: 4 },
];

function scoreLocalFoodMatch(foodName, query) {
  const name = foodName.toLowerCase();
  const q = query.toLowerCase().trim();
  if (name === q) return 3;
  if (name.includes(q)) return 2;

  const queryWords = q.split(/\s+/).filter(Boolean);
  const matchedWords = queryWords.filter((word) => name.includes(word)).length;
  return matchedWords > 0 ? 1 : 0;
}

function searchLocalFoods(query) {
  return LOCAL_FOOD_LIBRARY
    .map((item) => ({ item, score: scoreLocalFoodMatch(item.food_name, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ item }) => ({ food_name: item.food_name }));
}

function fetchLocalFoodDetails(query) {
  const match = LOCAL_FOOD_LIBRARY
    .map((item) => ({ item, score: scoreLocalFoodMatch(item.food_name, query) }))
    .sort((a, b) => b.score - a.score)[0];

  if (!match || match.score === 0) {
    throw new Error("No local nutrition data found for that food.");
  }

  return match.item;
}

async function startServer() {
  const db = await initializeDatabase();
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.type("html").send(`
      <html>
        <head><title>TrainGenie API</title></head>
        <body style="font-family: Arial, sans-serif; padding: 32px; background: #111827; color: white;">
          <h1 style="margin-bottom: 12px;">TrainGenie backend is running</h1>
          <p style="margin-bottom: 8px;">This is the backend server, not the React UI.</p>
          <p style="margin-bottom: 8px;">Run <code>npm run dev</code> to start both client and server together.</p>
          <p style="margin-bottom: 8px;">Health check: <a href="/api/health" style="color: #c084fc;">/api/health</a></p>
          <p>The server exposes auth, workouts, meals, progress, nutrition, and AI routes under <code>/api</code>.</p>
        </body>
      </html>
    `);
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/auth/register", async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await db.get("SELECT id FROM users WHERE email = ?", normalizedEmail);
    if (existingUser) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.run(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      name.trim(),
      normalizedEmail,
      passwordHash
    );

    const user = {
      id: result.lastID,
      name: name.trim(),
      email: normalizedEmail,
    };

    return res.status(201).json({
      token: createToken(user),
      user,
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await db.get(
      "SELECT id, name, email, password_hash FROM users WHERE email = ?",
      email.trim().toLowerCase()
    );

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    return res.json({
      token: createToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  });

  app.get("/api/auth/me", authenticateToken, async (req, res) => {
    const user = await db.get("SELECT id, name, email FROM users WHERE id = ?", req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.json({ user });
  });

  app.get("/api/workouts", authenticateToken, async (req, res) => {
    const rows = await db.all(
      `
        SELECT
          ws.id AS session_id,
          ws.name AS session_name,
          ws.muscle_group,
          ws.session_date,
          we.id AS exercise_id,
          we.name AS exercise_name,
          wset.id AS set_id,
          wset.reps,
          wset.weight,
          wset.type AS set_type
        FROM workout_sessions ws
        LEFT JOIN workout_exercises we ON we.session_id = ws.id
        LEFT JOIN workout_sets wset ON wset.exercise_id = we.id
        WHERE ws.user_id = ?
        ORDER BY ws.session_date DESC, ws.id DESC, we.sort_order ASC, wset.sort_order ASC
      `,
      req.user.id
    );

    const workouts = formatWorkoutRows(rows);
    return res.json({
      workouts,
      summary: calculateWorkoutSummary(workouts),
    });
  });

  app.post("/api/workouts", authenticateToken, async (req, res) => {
    const { name, muscleGroup, sessionDate, exercises } = req.body;

    if (!name || !muscleGroup || !sessionDate || !Array.isArray(exercises) || exercises.length === 0) {
      return res.status(400).json({ error: "Workout name, muscle group, date, and exercises are required." });
    }

    const sessionResult = await db.run(
      "INSERT INTO workout_sessions (user_id, name, muscle_group, session_date) VALUES (?, ?, ?, ?)",
      req.user.id,
      name.trim(),
      muscleGroup.trim(),
      sessionDate
    );

    for (let exerciseIndex = 0; exerciseIndex < exercises.length; exerciseIndex += 1) {
      const exercise = exercises[exerciseIndex];
      const exerciseResult = await db.run(
        "INSERT INTO workout_exercises (session_id, name, sort_order) VALUES (?, ?, ?)",
        sessionResult.lastID,
        exercise.name.trim(),
        exerciseIndex
      );

      for (let setIndex = 0; setIndex < exercise.sets.length; setIndex += 1) {
        const set = exercise.sets[setIndex];
        await db.run(
          "INSERT INTO workout_sets (exercise_id, reps, weight, type, sort_order) VALUES (?, ?, ?, ?, ?)",
          exerciseResult.lastID,
          Number(set.reps),
          Number(set.weight),
          set.type || "normal",
          setIndex
        );
      }
    }

    return res.status(201).json({ success: true });
  });

  app.delete("/api/workouts/:id", authenticateToken, async (req, res) => {
    const session = await db.get(
      "SELECT id FROM workout_sessions WHERE id = ? AND user_id = ?",
      req.params.id,
      req.user.id
    );

    if (!session) {
      return res.status(404).json({ error: "Workout not found." });
    }

    await db.run("DELETE FROM workout_sessions WHERE id = ?", req.params.id);
    return res.json({ success: true });
  });

  app.get("/api/meals", authenticateToken, async (req, res) => {
    const loggedDate = req.query.date;

    if (!loggedDate) {
      return res.status(400).json({ error: "A date query parameter is required." });
    }

    const meals = await db.all(
      `
        SELECT
          id,
          meal_type AS mealType,
          food_name AS name,
          quantity,
          unit,
          calories,
          protein,
          carbs,
          fat,
          logged_date AS date
        FROM meal_logs
        WHERE user_id = ? AND logged_date = ?
        ORDER BY created_at ASC, id ASC
      `,
      req.user.id,
      loggedDate
    );

    return res.json({ meals });
  });

  app.post("/api/meals", authenticateToken, async (req, res) => {
    const { mealType, name, quantity, unit, calories, protein, carbs, fat, date } = req.body;

    if (!mealType || !name || !quantity || !unit || !date) {
      return res.status(400).json({ error: "Meal type, name, quantity, unit, and date are required." });
    }

    const result = await db.run(
      `
        INSERT INTO meal_logs (
          user_id, meal_type, food_name, quantity, unit, calories, protein, carbs, fat, logged_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      req.user.id,
      mealType,
      name,
      Number(quantity),
      unit,
      Number(calories || 0),
      Number(protein || 0),
      Number(carbs || 0),
      Number(fat || 0),
      date
    );

    const meal = await db.get(
      `
        SELECT
          id,
          meal_type AS mealType,
          food_name AS name,
          quantity,
          unit,
          calories,
          protein,
          carbs,
          fat,
          logged_date AS date
        FROM meal_logs
        WHERE id = ?
      `,
      result.lastID
    );

    return res.status(201).json({ meal });
  });

  app.delete("/api/meals/:id", authenticateToken, async (req, res) => {
    const meal = await db.get(
      "SELECT id FROM meal_logs WHERE id = ? AND user_id = ?",
      req.params.id,
      req.user.id
    );

    if (!meal) {
      return res.status(404).json({ error: "Meal log not found." });
    }

    await db.run("DELETE FROM meal_logs WHERE id = ?", req.params.id);
    return res.json({ success: true });
  });

  app.get("/api/progress/weights", authenticateToken, async (req, res) => {
    const weights = await db.all(
      `
        SELECT id, weight, notes, logged_date AS date
        FROM weight_logs
        WHERE user_id = ?
        ORDER BY logged_date DESC, id DESC
      `,
      req.user.id
    );

    const workoutsRaw = await db.all(
      `
        SELECT
          ws.id AS session_id,
          ws.name AS session_name,
          ws.muscle_group,
          ws.session_date,
          we.id AS exercise_id,
          we.name AS exercise_name,
          wset.id AS set_id,
          wset.reps,
          wset.weight,
          wset.type AS set_type
        FROM workout_sessions ws
        LEFT JOIN workout_exercises we ON we.session_id = ws.id
        LEFT JOIN workout_sets wset ON wset.exercise_id = we.id
        WHERE ws.user_id = ?
        ORDER BY ws.session_date DESC, ws.id DESC, we.sort_order ASC, wset.sort_order ASC
      `,
      req.user.id
    );
    const workouts = formatWorkoutRows(workoutsRaw);

    return res.json({
      weights,
      summary: calculateWorkoutSummary(workouts),
    });
  });

  app.post("/api/progress/weights", authenticateToken, async (req, res) => {
    const { weight, date, notes } = req.body;

    if (!weight || !date) {
      return res.status(400).json({ error: "Weight and date are required." });
    }

    const result = await db.run(
      "INSERT INTO weight_logs (user_id, weight, notes, logged_date) VALUES (?, ?, ?, ?)",
      req.user.id,
      Number(weight),
      notes || "",
      date
    );

    const entry = await db.get(
      "SELECT id, weight, notes, logged_date AS date FROM weight_logs WHERE id = ?",
      result.lastID
    );

    return res.status(201).json({ entry });
  });

  app.delete("/api/progress/weights/:id", authenticateToken, async (req, res) => {
    const entry = await db.get(
      "SELECT id FROM weight_logs WHERE id = ? AND user_id = ?",
      req.params.id,
      req.user.id
    );

    if (!entry) {
      return res.status(404).json({ error: "Weight entry not found." });
    }

    await db.run("DELETE FROM weight_logs WHERE id = ?", req.params.id);
    return res.json({ success: true });
  });

  app.get("/api/nutrition/search", async (req, res) => {
    if (!req.query.query) {
      return res.status(400).json({ error: "A query parameter is required." });
    }

    try {
      let results = [];

      if (hasNutritionixConfig()) {
        try {
          const data = await fetchNutritionSearch(req.query.query);
          results = data.common.slice(0, 5);
        } catch (error) {
          if (shouldFallbackFromNutritionix(error)) {
            try {
              results = await searchOpenFoodFacts(req.query.query);
            } catch (openFoodFactsError) {
              results = searchLocalFoods(req.query.query);
            }
          } else {
            throw error;
          }
        }
      } else {
        try {
          results = await searchOpenFoodFacts(req.query.query);
        } catch (openFoodFactsError) {
          results = searchLocalFoods(req.query.query);
        }
      }

      if (!results.length) {
        results = searchLocalFoods(req.query.query);
      }

      return res.json({ results });
    } catch (error) {
      console.error("Nutrition search error:", error.details || error.message);
      return res.status(502).json({
        error:
          "Unable to fetch nutrition results right now. Please verify your Nutritionix credentials or try a simpler food search.",
      });
    }
  });

  app.post("/api/nutrition/details", async (req, res) => {
    if (!req.body.query) {
      return res.status(400).json({ error: "A food query is required." });
    }

    try {
      let food;

      if (hasNutritionixConfig()) {
        try {
          const data = await fetchNutritionDetails(req.body.query);
          food = data.foods[0];
        } catch (error) {
          if (shouldFallbackFromNutritionix(error)) {
            try {
              food = await fetchOpenFoodFactsDetails(req.body.query);
            } catch (openFoodFactsError) {
              food = fetchLocalFoodDetails(req.body.query);
            }
          } else {
            throw error;
          }
        }
      } else {
        try {
          food = await fetchOpenFoodFactsDetails(req.body.query);
        } catch (openFoodFactsError) {
          food = fetchLocalFoodDetails(req.body.query);
        }
      }

      return res.json({ food });
    } catch (error) {
      console.error("Nutrition details error:", error.details || error.message);
      return res.status(502).json({
        error:
          "Unable to fetch nutrition details right now. Please verify your Nutritionix credentials or try a different food.",
      });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    const optionalUser = getOptionalUserFromRequest(req);
    let progressSummary = { totalSessions: 0 };
    let latestWeightEntry = null;

    if (optionalUser?.id) {
      progressSummary = await db.get(
        "SELECT COUNT(*) AS totalSessions FROM workout_sessions WHERE user_id = ?",
        optionalUser.id
      );
      latestWeightEntry = await db.get(
        "SELECT weight FROM weight_logs WHERE user_id = ? ORDER BY logged_date DESC, id DESC LIMIT 1",
        optionalUser.id
      );
    }

    try {
      if (!GEMINI_API_KEY) {
        throw new Error("Gemini API key is not configured.");
      }

      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent(
        `You are TrainGenie, a concise fitness assistant. Keep answers practical, safe, and easy to follow.\n\nUser question: ${message}`
      );
      const reply = result.response.text();

      if (optionalUser?.id) {
        await db.run(
          "INSERT INTO chat_messages (user_id, role, message) VALUES (?, ?, ?)",
          optionalUser.id,
          "user",
          message
        );
        await db.run(
          "INSERT INTO chat_messages (user_id, role, message) VALUES (?, ?, ?)",
          optionalUser.id,
          "assistant",
          reply
        );
      }

      return res.json({ reply });
    } catch (error) {
      console.error("Gemini error:", error.message || error);

      const reply = generateCoachFallback(message, {
        totalSessions: progressSummary?.totalSessions || 0,
        latestWeight: latestWeightEntry?.weight,
      });

      if (optionalUser?.id) {
        await db.run(
          "INSERT INTO chat_messages (user_id, role, message) VALUES (?, ?, ?)",
          optionalUser.id,
          "user",
          message
        );
        await db.run(
          "INSERT INTO chat_messages (user_id, role, message) VALUES (?, ?, ?)",
          optionalUser.id,
          "assistant",
          reply
        );
      }

      return res.json({ reply, mode: "fallback" });
    }
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: "Internal server error." });
  });

  app.listen(PORT, () => {
    console.log(`TrainGenie backend running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
