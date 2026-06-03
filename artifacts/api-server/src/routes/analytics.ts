import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable, categoriesTable } from "@workspace/db";
import { eq, sql, desc, and } from "drizzle-orm";

const router = Router();

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

router.get("/analytics/summary", async (req, res) => {
  try {
    const month = (req.query.month as string) || currentMonth();

    const rows = await db
      .select({
        type: transactionsTable.type,
        total: sql<number>`cast(sum(cast(${transactionsTable.amount} as numeric)) as float)`,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(transactionsTable)
      .where(sql`LEFT(${transactionsTable.date}, 7) = ${month}`)
      .groupBy(transactionsTable.type);

    const incomeRow = rows.find((r) => r.type === "income");
    const expenseRow = rows.find((r) => r.type === "expense");
    const totalIncome = incomeRow?.total ?? 0;
    const totalExpenses = expenseRow?.total ?? 0;
    const transactionCount = (incomeRow?.count ?? 0) + (expenseRow?.count ?? 0);

    // top expense category
    const topCatRows = await db
      .select({
        name: categoriesTable.name,
        total: sql<number>`cast(sum(cast(${transactionsTable.amount} as numeric)) as float)`,
      })
      .from(transactionsTable)
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .where(
        and(
          sql`LEFT(${transactionsTable.date}, 7) = ${month}`,
          eq(transactionsTable.type, "expense")
        )
      )
      .groupBy(categoriesTable.name)
      .orderBy(desc(sql`sum(cast(${transactionsTable.amount} as numeric))`))
      .limit(1);

    res.json({
      month,
      totalIncome,
      totalExpenses,
      netSavings: totalIncome - totalExpenses,
      transactionCount,
      topExpenseCategory: topCatRows[0]?.name ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

router.get("/analytics/category-breakdown", async (req, res) => {
  try {
    const month = (req.query.month as string) || currentMonth();

    const totalRow = await db
      .select({ total: sql<number>`cast(sum(cast(${transactionsTable.amount} as numeric)) as float)` })
      .from(transactionsTable)
      .where(
        and(
          sql`LEFT(${transactionsTable.date}, 7) = ${month}`,
          eq(transactionsTable.type, "expense")
        )
      );
    const grandTotal = totalRow[0]?.total ?? 0;

    const rows = await db
      .select({
        categoryId: transactionsTable.categoryId,
        categoryName: sql<string>`coalesce(${categoriesTable.name}, 'Uncategorized')`,
        color: sql<string>`coalesce(${categoriesTable.color}, '#6B7280')`,
        amount: sql<number>`cast(sum(cast(${transactionsTable.amount} as numeric)) as float)`,
        transactionCount: sql<number>`cast(count(*) as int)`,
      })
      .from(transactionsTable)
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .where(
        and(
          sql`LEFT(${transactionsTable.date}, 7) = ${month}`,
          eq(transactionsTable.type, "expense")
        )
      )
      .groupBy(transactionsTable.categoryId, categoriesTable.name, categoriesTable.color)
      .orderBy(desc(sql`sum(cast(${transactionsTable.amount} as numeric))`));

    res.json(
      rows.map((r) => ({
        categoryId: r.categoryId ?? null,
        categoryName: r.categoryName,
        color: r.color,
        amount: r.amount,
        percentage: grandTotal > 0 ? Math.round((r.amount / grandTotal) * 1000) / 10 : 0,
        transactionCount: r.transactionCount,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch category breakdown" });
  }
});

router.get("/analytics/trend", async (req, res) => {
  try {
    const months = parseInt((req.query.months as string) || "6", 10);

    const rows = await db
      .select({
        month: sql<string>`LEFT(${transactionsTable.date}, 7)`,
        type: transactionsTable.type,
        total: sql<number>`cast(sum(cast(${transactionsTable.amount} as numeric)) as float)`,
      })
      .from(transactionsTable)
      .where(
        sql`LEFT(${transactionsTable.date}, 7) >= to_char(date_trunc('month', now()) - interval '${sql.raw(String(months - 1))} months', 'YYYY-MM')`
      )
      .groupBy(sql`LEFT(${transactionsTable.date}, 7)`, transactionsTable.type)
      .orderBy(sql`LEFT(${transactionsTable.date}, 7)`);

    // Collect all months
    const monthMap = new Map<string, { income: number; expenses: number }>();
    for (const row of rows) {
      if (!monthMap.has(row.month)) monthMap.set(row.month, { income: 0, expenses: 0 });
      const entry = monthMap.get(row.month)!;
      if (row.type === "income") entry.income = row.total;
      else entry.expenses = row.total;
    }

    const result = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, { income, expenses }]) => ({
        month,
        income,
        expenses,
        net: income - expenses,
      }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch trend" });
  }
});

router.get("/analytics/recent-transactions", async (req, res) => {
  try {
    const limit = parseInt((req.query.limit as string) || "10", 10);

    const rows = await db
      .select({
        id: transactionsTable.id,
        date: transactionsTable.date,
        amount: transactionsTable.amount,
        description: transactionsTable.description,
        type: transactionsTable.type,
        categoryId: transactionsTable.categoryId,
        createdAt: transactionsTable.createdAt,
        categoryName: categoriesTable.name,
        categoryColor: categoriesTable.color,
      })
      .from(transactionsTable)
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
      .limit(limit);

    res.json(
      rows.map((tx) => ({
        id: tx.id,
        date: tx.date,
        amount: parseFloat(tx.amount),
        description: tx.description,
        type: tx.type,
        categoryId: tx.categoryId ?? null,
        categoryName: tx.categoryName ?? null,
        categoryColor: tx.categoryColor ?? null,
        createdAt: tx.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch recent transactions" });
  }
});

router.get("/analytics/budget-status", async (req, res) => {
  try {
    const month = (req.query.month as string) || currentMonth();

    const categories = await db
      .select()
      .from(categoriesTable)
      .where(sql`${categoriesTable.monthlyLimit} is not null`);

    const spendingRows = await db
      .select({
        categoryId: transactionsTable.categoryId,
        spent: sql<number>`cast(sum(cast(${transactionsTable.amount} as numeric)) as float)`,
      })
      .from(transactionsTable)
      .where(
        and(
          sql`LEFT(${transactionsTable.date}, 7) = ${month}`,
          eq(transactionsTable.type, "expense")
        )
      )
      .groupBy(transactionsTable.categoryId);

    const spendingMap = new Map(spendingRows.map((r) => [r.categoryId, r.spent]));

    res.json(
      categories.map((cat) => {
        const monthlyLimit = parseFloat(cat.monthlyLimit ?? "0");
        const spent = spendingMap.get(cat.id) ?? 0;
        const remaining = monthlyLimit - spent;
        const percentUsed = monthlyLimit > 0 ? Math.round((spent / monthlyLimit) * 1000) / 10 : 0;
        return {
          categoryId: cat.id,
          categoryName: cat.name,
          color: cat.color,
          monthlyLimit,
          spent,
          remaining,
          percentUsed,
          isOverBudget: spent > monthlyLimit,
        };
      })
    );
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch budget status" });
  }
});

export default router;
