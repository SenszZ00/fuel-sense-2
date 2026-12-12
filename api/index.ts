import { attachDatabasePool } from "@neon/functions";
import { Hono } from "hono";
import { Pool } from "pg";
import { calculateGuidance } from "./guidance.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const pool = new Pool({ connectionString: databaseUrl, max: 5 });
attachDatabasePool(pool);

const app = new Hono();

app.get("/health", async (context) => {
  try {
    await pool.query("SELECT 1");
    return context.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Database health check failed", error);
    return context.json(
      { status: "error", database: "unavailable" },
      503,
    );
  }
});

app.get("/api/v1/forecasts", async (context) => {
  const requestedFuelType = context.req.query("fuel_type");
  if (
    requestedFuelType !== undefined &&
    requestedFuelType !== "gasoline" &&
    requestedFuelType !== "diesel"
  ) {
    return context.json({ error: "Unsupported fuel_type" }, 400);
  }

  try {
    const result = await pool.query(
      `SELECT fuel_type,
              region,
              adjustment_date,
              current_price_per_liter,
              predicted_price_per_liter,
              lower_bound_per_liter,
              upper_bound_per_liter,
              confidence,
              source,
              model_version,
              generated_at
       FROM weekly_fuel_forecasts
       WHERE region = $1
         AND adjustment_date >= CURRENT_DATE
         AND ($2::text IS NULL OR fuel_type = $2)
       ORDER BY adjustment_date, fuel_type`,
      ["Davao City", requestedFuelType ?? null],
    );

    return context.json({ forecasts: result.rows });
  } catch (error) {
    console.error("Fuel forecast query failed", error);
    return context.json({ error: "Forecast service unavailable" }, 503);
  }
});

app.post("/api/v1/guidance", async (context) => {
  let body: unknown;
  try {
    body = await context.req.json();
  } catch {
    return context.json({ error: "Request body must be valid JSON" }, 400);
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return context.json({ error: "Request body must be an object" }, 400);
  }

  const input = body as Record<string, unknown>;
  const fuelType = input.fuel_type;
  const availableLiters = input.available_liters;
  const tankCapacityLiters = input.tank_capacity_liters;
  const dailyUseLiters = input.daily_use_liters;

  if (
    (fuelType !== "gasoline" && fuelType !== "diesel") ||
    typeof availableLiters !== "number" ||
    typeof tankCapacityLiters !== "number" ||
    typeof dailyUseLiters !== "number" ||
    !Number.isFinite(availableLiters) ||
    !Number.isFinite(tankCapacityLiters) ||
    !Number.isFinite(dailyUseLiters) ||
    availableLiters < 0 ||
    tankCapacityLiters <= 0 ||
    availableLiters > tankCapacityLiters ||
    dailyUseLiters <= 0
  ) {
    return context.json({ error: "Invalid fuel usage details" }, 400);
  }

  try {
    const result = await pool.query<{
      adjustment_date: string;
      current_price_per_liter: string;
      predicted_price_per_liter: string;
      confidence: string | null;
      source: string;
      model_version: string;
    }>(
      `SELECT adjustment_date::text,
              current_price_per_liter::text,
              predicted_price_per_liter::text,
              confidence::text,
              source,
              model_version
       FROM weekly_fuel_forecasts
       WHERE region = $1
         AND fuel_type = $2
         AND adjustment_date >= CURRENT_DATE
       ORDER BY adjustment_date, generated_at DESC
       LIMIT 1`,
      ["Davao City", fuelType],
    );
    const forecast = result.rows[0];
    if (!forecast) {
      return context.json(
        { error: "No published Davao City forecast is available yet" },
        503,
      );
    }

    const adjustmentDate = new Date(`${forecast.adjustment_date}T00:00:00Z`);
    const today = new Date();
    const todayUtc = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate(),
    );
    const daysUntilAdjustment = Math.max(
      0,
      Math.ceil((adjustmentDate.getTime() - todayUtc) / 86_400_000),
    );
    const guidance = calculateGuidance({
      currentPrice: Number(forecast.current_price_per_liter),
      forecastPrice: Number(forecast.predicted_price_per_liter),
      availableLiters,
      tankCapacityLiters,
      dailyUseLiters,
      daysUntilAdjustment,
    });

    return context.json({
      fuel_type: fuelType,
      region: "Davao City",
      adjustment_date: forecast.adjustment_date,
      confidence: forecast.confidence === null ? null : Number(forecast.confidence),
      source: forecast.source,
      model_version: forecast.model_version,
      ...guidance,
      currency: "PHP",
      unit: "liter",
      persisted_user_data: false,
    });
  } catch (error) {
    console.error("Refueling guidance query failed", error);
    return context.json({ error: "Guidance service unavailable" }, 503);
  }
});

export default app;
