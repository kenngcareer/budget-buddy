/**
 * Seed script — populates demo data for Pocket budgeting app.
 * Safe to re-run: skips if data already exists.
 *
 * Run with:  pnpm --filter @workspace/db run seed
 */
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";
import { categoriesTable, transactionsTable } from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function seed() {
  // ── 1. Skip if already seeded ────────────────────────────────────────────
  const existing = await db.select().from(categoriesTable).limit(1);
  if (existing.length > 0) {
    console.log("Database already seeded — skipping.");
    await pool.end();
    return;
  }

  // ── 2. Categories ─────────────────────────────────────────────────────────
  const cats = await db
    .insert(categoriesTable)
    .values([
      { name: "Rent & Housing",  color: "#6366F1", monthlyLimit: "2500" },
      { name: "Groceries",       color: "#10B981", monthlyLimit: "600"  },
      { name: "Dining Out",      color: "#F59E0B", monthlyLimit: "400"  },
      { name: "Transport",       color: "#3B82F6", monthlyLimit: "250"  },
      { name: "Utilities",       color: "#8B5CF6", monthlyLimit: "200"  },
      { name: "Entertainment",   color: "#EC4899", monthlyLimit: "150"  },
      { name: "Health & Fitness",color: "#14B8A6", monthlyLimit: "120"  },
      { name: "Shopping",        color: "#F97316", monthlyLimit: "300"  },
      { name: "Subscriptions",   color: "#6B7280", monthlyLimit: "80"   },
      { name: "Travel",          color: "#EF4444", monthlyLimit: null   },
    ])
    .returning();

  const byName = Object.fromEntries(cats.map((c) => [c.name, c.id]));

  // ── 3. Helper ─────────────────────────────────────────────────────────────
  function d(year: number, month: number, day: number) {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  function tx(
    date: string,
    description: string,
    amount: string,
    type: "income" | "expense",
    category: string | null
  ) {
    return { date, description, amount, type, categoryId: category ? byName[category] : null };
  }

  // ── 4. Transactions — 6 months Jan–Jun 2026 ───────────────────────────────
  const rows = [
    // ── January 2026 ──────────────────────────────────────────────────────
    tx(d(2026,1,1),  "Salary - January",              "4800.00", "income",  null),
    tx(d(2026,1,2),  "Rent payment",                  "2200.00", "expense", "Rent & Housing"),
    tx(d(2026,1,3),  "Whole Foods grocery run",        "132.50",  "expense", "Groceries"),
    tx(d(2026,1,5),  "Netflix subscription",            "17.99",  "expense", "Subscriptions"),
    tx(d(2026,1,6),  "Monthly transit pass",            "52.00",  "expense", "Transport"),
    tx(d(2026,1,7),  "Thai place dinner",               "46.00",  "expense", "Dining Out"),
    tx(d(2026,1,10), "Electricity bill",                "88.50",  "expense", "Utilities"),
    tx(d(2026,1,12), "Trader Joe's",                    "74.30",  "expense", "Groceries"),
    tx(d(2026,1,14), "Cinema tickets",                  "28.00",  "expense", "Entertainment"),
    tx(d(2026,1,15), "Gym membership",                  "45.00",  "expense", "Health & Fitness"),
    tx(d(2026,1,17), "Uber ride",                       "18.50",  "expense", "Transport"),
    tx(d(2026,1,19), "Amazon — household supplies",     "67.20",  "expense", "Shopping"),
    tx(d(2026,1,21), "Brunch with friends",             "38.00",  "expense", "Dining Out"),
    tx(d(2026,1,22), "Internet bill",                   "55.00",  "expense", "Utilities"),
    tx(d(2026,1,25), "Grocery top-up",                  "42.10",  "expense", "Groceries"),
    tx(d(2026,1,28), "Freelance bonus",                "650.00",  "income",  null),

    // ── February 2026 ─────────────────────────────────────────────────────
    tx(d(2026,2,1),  "Salary - February",             "4800.00", "income",  null),
    tx(d(2026,2,1),  "Rent payment",                  "2200.00", "expense", "Rent & Housing"),
    tx(d(2026,2,3),  "Grocery run",                    "118.40",  "expense", "Groceries"),
    tx(d(2026,2,5),  "Spotify premium",                  "9.99",  "expense", "Subscriptions"),
    tx(d(2026,2,6),  "Monthly transit pass",             "52.00",  "expense", "Transport"),
    tx(d(2026,2,8),  "Valentine's dinner",              "95.00",  "expense", "Dining Out"),
    tx(d(2026,2,10), "Gas & electric",                  "92.00",  "expense", "Utilities"),
    tx(d(2026,2,12), "Trader Joe's",                    "66.80",  "expense", "Groceries"),
    tx(d(2026,2,14), "Movie night",                     "22.00",  "expense", "Entertainment"),
    tx(d(2026,2,15), "Yoga classes (4-pack)",            "80.00",  "expense", "Health & Fitness"),
    tx(d(2026,2,17), "Clothing haul",                   "124.00", "expense", "Shopping"),
    tx(d(2026,2,20), "Coffee shop",                      "14.50",  "expense", "Dining Out"),
    tx(d(2026,2,22), "Internet bill",                    "55.00",  "expense", "Utilities"),
    tx(d(2026,2,24), "Grocery top-up",                   "38.60",  "expense", "Groceries"),

    // ── March 2026 ────────────────────────────────────────────────────────
    tx(d(2026,3,1),  "Salary - March",                "4800.00", "income",  null),
    tx(d(2026,3,1),  "Rent payment",                  "2200.00", "expense", "Rent & Housing"),
    tx(d(2026,3,3),  "Whole Foods",                    "145.20",  "expense", "Groceries"),
    tx(d(2026,3,5),  "Netflix subscription",            "17.99",  "expense", "Subscriptions"),
    tx(d(2026,3,6),  "Monthly transit pass",            "52.00",  "expense", "Transport"),
    tx(d(2026,3,8),  "Sushi night",                     "72.00",  "expense", "Dining Out"),
    tx(d(2026,3,10), "Electricity bill",                "83.00",  "expense", "Utilities"),
    tx(d(2026,3,12), "Trader Joe's",                    "58.90",  "expense", "Groceries"),
    tx(d(2026,3,14), "Museum visit + lunch",             "35.00",  "expense", "Entertainment"),
    tx(d(2026,3,15), "Gym membership",                  "45.00",  "expense", "Health & Fitness"),
    tx(d(2026,3,18), "Amazon — electronics",           "189.00",  "expense", "Shopping"),
    tx(d(2026,3,20), "Lunch out",                       "25.50",  "expense", "Dining Out"),
    tx(d(2026,3,22), "Internet bill",                   "55.00",  "expense", "Utilities"),
    tx(d(2026,3,25), "Grocery top-up",                  "44.60",  "expense", "Groceries"),
    tx(d(2026,3,28), "Side project income",            "300.00",  "income",  null),

    // ── April 2026 ────────────────────────────────────────────────────────
    tx(d(2026,4,1),  "Salary - April",                "4800.00", "income",  null),
    tx(d(2026,4,1),  "Rent payment",                  "2200.00", "expense", "Rent & Housing"),
    tx(d(2026,4,2),  "Spring vacation flights",       "540.00",  "expense", "Travel"),
    tx(d(2026,4,3),  "Grocery run",                   "128.10",  "expense", "Groceries"),
    tx(d(2026,4,5),  "Spotify premium",                 "9.99",  "expense", "Subscriptions"),
    tx(d(2026,4,6),  "Monthly transit pass",            "52.00",  "expense", "Transport"),
    tx(d(2026,4,8),  "Hotel — vacation",              "320.00",  "expense", "Travel"),
    tx(d(2026,4,9),  "Restaurant on vacation",         "88.00",  "expense", "Dining Out"),
    tx(d(2026,4,10), "Gas & electric",                 "79.00",  "expense", "Utilities"),
    tx(d(2026,4,12), "Trader Joe's",                   "62.40",  "expense", "Groceries"),
    tx(d(2026,4,15), "Concert tickets",                "90.00",  "expense", "Entertainment"),
    tx(d(2026,4,15), "Gym membership",                 "45.00",  "expense", "Health & Fitness"),
    tx(d(2026,4,18), "New shoes",                      "85.00",  "expense", "Shopping"),
    tx(d(2026,4,20), "Dinner with colleagues",         "55.00",  "expense", "Dining Out"),
    tx(d(2026,4,22), "Internet bill",                  "55.00",  "expense", "Utilities"),
    tx(d(2026,4,25), "Grocery top-up",                 "36.80",  "expense", "Groceries"),
    tx(d(2026,4,28), "Bonus payment",                "1800.00",  "income",  null),

    // ── May 2026 ──────────────────────────────────────────────────────────
    tx(d(2026,5,1),  "Salary - May",                  "4800.00", "income",  null),
    tx(d(2026,5,1),  "Rent payment",                  "2200.00", "expense", "Rent & Housing"),
    tx(d(2026,5,3),  "Whole Foods",                    "152.30",  "expense", "Groceries"),
    tx(d(2026,5,5),  "Netflix subscription",            "17.99",  "expense", "Subscriptions"),
    tx(d(2026,5,6),  "Monthly transit pass",            "52.00",  "expense", "Transport"),
    tx(d(2026,5,8),  "Italian restaurant",              "62.00",  "expense", "Dining Out"),
    tx(d(2026,5,10), "Electricity bill",                "75.00",  "expense", "Utilities"),
    tx(d(2026,5,12), "Trader Joe's",                    "71.20",  "expense", "Groceries"),
    tx(d(2026,5,14), "Online course subscription",      "64.00",  "expense", "Subscriptions"),
    tx(d(2026,5,15), "Running shoes",                   "95.00",  "expense", "Health & Fitness"),
    tx(d(2026,5,17), "Summer clothes",                 "148.00",  "expense", "Shopping"),
    tx(d(2026,5,18), "Brunch",                          "32.00",  "expense", "Dining Out"),
    tx(d(2026,5,22), "Internet bill",                   "55.00",  "expense", "Utilities"),
    tx(d(2026,5,25), "Grocery top-up",                  "47.90",  "expense", "Groceries"),
    tx(d(2026,5,27), "Museum visit + lunch",             "35.00",  "expense", "Entertainment"),
    tx(d(2026,5,29), "Dentist copay",                   "28.00",  "expense", "Health & Fitness"),
    tx(d(2026,5,30), "Freelance project",               "900.00",  "income",  null),

    // ── June 2026 (partial — current month) ───────────────────────────────
    tx(d(2026,6,1),  "Salary - June",                 "4800.00", "income",  null),
    tx(d(2026,6,1),  "Rent payment",                  "2200.00", "expense", "Rent & Housing"),
    tx(d(2026,6,2),  "Whole Foods monthly haul",        "145.00",  "expense", "Groceries"),
    tx(d(2026,6,3),  "Monthly transit pass",             "52.00",  "expense", "Transport"),
  ];

  await db.insert(transactionsTable).values(rows);

  console.log(`✅ Seeded ${cats.length} categories and ${rows.length} transactions.`);
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
