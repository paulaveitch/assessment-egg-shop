const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ─── State ────────────────────────────────────────────────────────────────────

let flock = []; // initial chickens from last /reset call

// ─── Chicken Logic ────────────────────────────────────────────────────────────

const CHICKEN_YEAR_DAYS = 100;
const MAX_CHICKEN_YEARS = 10;
const MAX_AGE_DAYS = CHICKEN_YEAR_DAYS * MAX_CHICKEN_YEARS; // 1000 days

/**
 * 1 + D * 0.01 is the number of DAYS between eggs (not eggs per day).
 * So a chicken lays 1 / (1 + D * 0.01) eggs per day at age D (in days).
 */
function eggsPerDay(ageDays) {
  return 1 / (1 + ageDays * 0.01);
}

/**
 * Calculate total eggs accumulated up to day T across the whole flock.
 * Each chicken lays eggs daily until it reaches MAX_AGE_DAYS.
 * Only female ("f") chickens lay eggs.
 */
function calculateEggsAtDay(flockSnapshot, T) {
  let totalEggs = 0;

  for (const chicken of flockSnapshot) {
    if (chicken.sex !== "f") continue;

    const startAgeDays = chicken.age * CHICKEN_YEAR_DAYS;

    for (let d = 1; d <= T; d++) {
      const ageToday = startAgeDays + d;
      if (ageToday >= MAX_AGE_DAYS) break; // chicken has died
      totalEggs += eggsPerDay(ageToday);
    }
  }

  return Math.floor(totalEggs);
}

// ─── Orders storage (per day) ─────────────────────────────────────────────────

let orders = {}; // { [day]: totalEggsOrdered }

function getOrderedEggsAtDay(T) {
  let total = 0;
  for (const [day, amount] of Object.entries(orders)) {
    if (Number(day) <= T) total += amount;
  }
  return total;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// EGG-1: Reset store
app.post("/reset", (req, res) => {
  const body = req.body;

  if (!Array.isArray(body)) {
    return res.status(400).json({ error: "Body must be an array of chickens" });
  }

  flock = body.map((c) => ({
    name: c.name,
    age: Number(c.age), // age in chicken-years
    sex: c.sex,
  }));

  orders = {};

  return res.status(205).send();
});

// EGG-2: Get stock at day T
app.get("/stock/:T", (req, res) => {
  const T = Number(req.params.T);

  if (isNaN(T) || T < 0) {
    return res.status(400).json({ error: "T must be a non-negative number" });
  }

  const produced = calculateEggsAtDay(flock, T);
  const ordered = getOrderedEggsAtDay(T);
  const available = Math.max(0, produced - ordered);

  return res.status(200).json({ eggs: available });
});

// EGG-3: Place order at day T
app.post("/order/:T", (req, res) => {
  const T = Number(req.params.T);
  const requested = req.body?.order?.eggs;

  if (isNaN(T) || T < 0) {
    return res.status(400).json({ error: "T must be a non-negative number" });
  }

  if (!requested || isNaN(requested) || requested <= 0) {
    return res.status(400).json({ error: "Invalid order quantity" });
  }

  const produced = calculateEggsAtDay(flock, T);
  const alreadyOrdered = getOrderedEggsAtDay(T);
  const available = Math.max(0, produced - alreadyOrdered);

  if (requested > available) {
    return res.status(404).json({ error: "Not enough stock" });
  }

  orders[T] = (orders[T] || 0) + requested;

  return res.status(201).json({ success: true, eggs: requested });
});

// ─── Start ─────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🐔 Emanuel's Egg Shop running at http://localhost:${PORT}`);
});
