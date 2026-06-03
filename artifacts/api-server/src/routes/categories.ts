import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/categories", async (req, res) => {
  try {
    const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.name);
    return res.json(
      categories.map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        icon: c.icon ?? null,
        monthlyLimit: c.monthlyLimit != null ? parseFloat(c.monthlyLimit) : null,
        createdAt: c.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.post("/categories", async (req, res) => {
  try {
    const { name, color, icon, monthlyLimit } = req.body;
    if (!name || !color) {
      return res.status(400).json({ error: "name and color are required" });
    }
    const [created] = await db
      .insert(categoriesTable)
      .values({
        name,
        color,
        icon: icon ?? null,
        monthlyLimit: monthlyLimit != null ? String(monthlyLimit) : null,
      })
      .returning();
    return res.status(201).json({
      id: created.id,
      name: created.name,
      color: created.color,
      icon: created.icon ?? null,
      monthlyLimit: created.monthlyLimit != null ? parseFloat(created.monthlyLimit) : null,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to create category" });
  }
});

router.get("/categories/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
    if (!cat) return res.status(404).json({ error: "Category not found" });
    return res.json({
      id: cat.id,
      name: cat.name,
      color: cat.color,
      icon: cat.icon ?? null,
      monthlyLimit: cat.monthlyLimit != null ? parseFloat(cat.monthlyLimit) : null,
      createdAt: cat.createdAt.toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch category" });
  }
});

router.patch("/categories/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { name, color, icon, monthlyLimit } = req.body;
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (color !== undefined) updates.color = color;
    if (icon !== undefined) updates.icon = icon;
    if (monthlyLimit !== undefined) updates.monthlyLimit = monthlyLimit != null ? String(monthlyLimit) : null;

    const [updated] = await db
      .update(categoriesTable)
      .set(updates)
      .where(eq(categoriesTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Category not found" });
    return res.json({
      id: updated.id,
      name: updated.name,
      color: updated.color,
      icon: updated.icon ?? null,
      monthlyLimit: updated.monthlyLimit != null ? parseFloat(updated.monthlyLimit) : null,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update category" });
  }
});

router.delete("/categories/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete category" });
  }
});

export default router;
