import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./core/storage/db/schema.ts",
  out: "./core/storage/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
