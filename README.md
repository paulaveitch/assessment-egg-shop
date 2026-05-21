# 🐔 Emanuel's Egg Shop

A REST API + UI for Emanuel the Chicken Farmer.

## Setup

```bash
npm install
npm start
```

Then open http://localhost:3000

## API Endpoints

### EGG-1 — Reset the store
```
POST /reset
Body: [{ "name": "...", "age": 1, "sex": "f" }]
Returns: 205 Reset Content
```

### EGG-2 — Check stock at day T
```
GET /stock/:T
Returns: { "eggs": 16 }
```

### EGG-3 — Place an order at day T
```
POST /order/:T
Body: { "order": { "eggs": 3 } }
Returns: 201 if stock available, 404 if not enough stock
```

### EGG-4 — UI
Visit http://localhost:3000 for the full graphical interface.

## Chicken Rules

- A chicken-year = 100 days
- A chicken dies at 10 chicken-years (1000 days)
- A female chicken lays `1 + D × 0.01` eggs per day (D = age in days)
- Only female chickens lay eggs

## Notes

- State is kept in memory — calling `/reset` clears all previous orders and sets the new flock.
- `/stock/:T` returns total eggs produced up to day T minus any eggs already ordered on or before day T.
- Orders are cumulative and tracked per day.
