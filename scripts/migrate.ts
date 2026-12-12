import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { Client } from "pg";

config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) {
  throw new Error("DATABASE_URL_UNPOOLED is required to run migrations");
}

const migration = await readFile(
  "api/migrations/001_create_fuel_forecasts.sql",
  "utf8",
);
const client = new Client({ connectionString });

try {
  await client.connect();
  await client.query(migration);
  console.log("Applied 001_create_fuel_forecasts.sql");
} finally {
  await client.end();
}
