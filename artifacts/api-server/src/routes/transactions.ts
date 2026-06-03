import { Router } from "express";
import { db } from "@workspace/db";
import { transactionsTable, categoriesTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";

const router = Router();

function buildFilter(categoryId?: string, type?: string, month?: string) {
  const conditions = [];
  if (categoryId) conditions.push(eq(transactionsTable.categoryId, parseInt(categoryId, 10)));
  if (type && (type === "income" || type === "expense")) {
    conditions.push(eq(transactionsTable.type, type));
  }
  if (month) {
    conditions.push(sql`LEFT(${transactionsTable.date}, 7) = ${month}`);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

function formatTx(tx: typeof transactionsTable.$inferSelect & { categoryName?: string | null; categoryColor?: string | null }) {
  return {
    id: tx.id,
    date: tx.date,
    amount: parseFloat(tx.amount),
    description: tx.description,
    type: tx.type,
    categoryId: tx.categoryId ?? null,
    categoryName: tx.categoryName ?? null,
    categoryColor: tx.categoryColor ?? null,
    createdAt: tx.createdAt.toISOString(),
  };
}

router.get("/transactions", async (req, res) => {
  try {
    const { categoryId, type, month } = req.query as Record<string, string | undefined>;
    const limit = parseInt((req.query.limit as string) || "50", 10);
    const offset = parseInt((req.query.offset as string) || "0", 10);

    const where = buildFilter(categoryId, type, month);

    const [rows, countResult] = await Promise.all([
      db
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
        .where(where)
        .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(transactionsTable)
        .where(where),
    ]);

    return res.json({
      items: rows.map(formatTx),
      total: countResult[0]?.count ?? 0,
      limit,
      offset,
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

router.post("/transactions", async (req, res) => {
  try {
    const { date, amount, description, type, categoryId } = req.body;
    if (!date || !amount || !description || !type) {
      return res.status(400).json({ error: "date, amount, description, and type are required" });
    }
    const [created] = await db
      .insert(transactionsTable)
      .values({
        date,
        amount: String(amount),
        description,
        type,
        categoryId: categoryId ?? null,
      })
      .returning();

    let categoryName: string | null = null;
    let categoryColor: string | null = null;
    if (created.categoryId) {
      const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, created.categoryId));
      categoryName = cat?.name ?? null;
      categoryColor = cat?.color ?? null;
    }

    return res.status(201).json(formatTx({ ...created, categoryName, categoryColor }));
  } catch (err) {
    return res.status(500).json({ error: "Failed to create transaction" });
  }
});

router.get("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [row] = await db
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
      .where(eq(transactionsTable.id, id));

    if (!row) return res.status(404).json({ error: "Transaction not found" });
    return res.json(formatTx(row));
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch transaction" });
  }
});

router.patch("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { date, amount, description, type, categoryId } = req.body;
    const updates: Record<string, unknown> = {};
    if (date !== undefined) updates.date = date;
    if (amount !== undefined) updates.amount = String(amount);
    if (description !== undefined) updates.description = description;
    if (type !== undefined) updates.type = type;
    if (categoryId !== undefined) updates.categoryId = categoryId ?? null;

    const [updated] = await db
      .update(transactionsTable)
      .set(updates)
      .where(eq(transactionsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Transaction not found" });

    let categoryName: string | null = null;
    let categoryColor: string | null = null;
    if (updated.categoryId) {
      const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, updated.categoryId));
      categoryName = cat?.name ?? null;
      categoryColor = cat?.color ?? null;
    }

    return res.json(formatTx({ ...updated, categoryName, categoryColor }));
  } catch (err) {
    return res.status(500).json({ error: "Failed to update transaction" });
  }
});

router.delete("/transactions/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(transactionsTable).where(eq(transactionsTable.id, id));
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete transaction" });
  }
});

export default router;
