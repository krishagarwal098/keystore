import { defineConfig } from "drizzle-kit";

// Reads DATABASE_URL so `npx drizzle-kit push` targets your hosted database (Neon, Supabase, ...).
// Falls back to the local sandbox database. (`drizzle.config.json` is the fixed local-sandbox variant.)
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/app_db" },
});
