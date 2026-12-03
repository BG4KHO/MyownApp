import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  nowIso,
  type GroceryItem,
  type MealEntry,
  type MealType,
  type Recipe,
  type WaterLog,
} from "../types";

export async function createRecipe(
  input: Pick<Recipe, "name"> & Partial<Pick<Recipe, "ingredients" | "notes">>,
  database: WorkbenchDatabase = db,
) {
  const recipe: Recipe = {
    ...baseRecord(),
    name: input.name.trim(),
    ingredients: input.ingredients ?? "",
    notes: input.notes ?? "",
  };
  await database.recipes.add(recipe);
  return recipe;
}

export async function createMealEntry(
  date: string,
  mealType: MealType,
  input: Pick<MealEntry, "title"> &
    Partial<Pick<MealEntry, "recipeId" | "location">>,
  database: WorkbenchDatabase = db,
) {
  const meal: MealEntry = {
    ...baseRecord(),
    date,
    mealType,
    title: input.title.trim(),
    recipeId: input.recipeId ?? null,
    location: input.location ?? "home",
    consumedAt: null,
  };
  await database.mealEntries.add(meal);
  return meal;
}

export async function updateMealEntry(
  id: string,
  changes: Partial<MealEntry>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.mealEntries.get(id);
  if (!current) throw new Error("餐饮记录不存在");
  const updated = { ...current, ...changes, id, updatedAt: nowIso() };
  await database.mealEntries.put(updated);
  return updated;
}

export async function toggleMealConsumed(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.mealEntries.get(id);
  if (!current) throw new Error("餐饮记录不存在");
  return updateMealEntry(
    id,
    { consumedAt: current.consumedAt ? null : nowIso() },
    database,
  );
}

export async function addWater(
  date: string,
  amountMl: number,
  database: WorkbenchDatabase = db,
) {
  const log: WaterLog = {
    ...baseRecord(),
    date,
    amountMl,
  };
  await database.waterLogs.add(log);
  return log;
}

function parseIngredients(ingredients: string) {
  return ingredients
    .split(/[\n,，、;；]/)
    .map((value) => value.trim())
    .filter(Boolean);
}

export async function generateGroceryList(
  weekStart: string,
  dates: string[],
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.mealEntries,
    database.recipes,
    database.groceryItems,
    async () => {
      const meals = (await database.mealEntries.toArray()).filter(
        (meal) =>
          !meal.deletedAt && dates.includes(meal.date) && Boolean(meal.recipeId),
      );
      const recipeIds = Array.from(
        new Set(meals.map((meal) => meal.recipeId).filter(Boolean)),
      ) as string[];
      const recipes = await database.recipes.bulkGet(recipeIds);
      const existing = (await database.groceryItems.toArray()).filter(
        (item) => !item.deletedAt && item.sourceWeek === weekStart,
      );
      const names = new Set(existing.map((item) => item.name));
      const additions: GroceryItem[] = [];
      for (const recipe of recipes) {
        if (!recipe || recipe.deletedAt) continue;
        for (const name of parseIngredients(recipe.ingredients)) {
          if (names.has(name)) continue;
          names.add(name);
          additions.push({
            ...baseRecord(),
            name,
            quantity: "",
            purchased: false,
            sourceWeek: weekStart,
          });
        }
      }
      if (additions.length) await database.groceryItems.bulkAdd(additions);
      return additions;
    },
  );
}

export async function toggleGroceryPurchased(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.groceryItems.get(id);
  if (!current) throw new Error("采购项不存在");
  await database.groceryItems.put({
    ...current,
    purchased: !current.purchased,
    updatedAt: nowIso(),
  });
}

export async function deleteRecipe(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.recipes.get(id);
  if (!current) throw new Error("食谱不存在");
  await database.recipes.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}

export async function deleteGroceryItem(
  id: string,
  database: WorkbenchDatabase = db,
) {
  const current = await database.groceryItems.get(id);
  if (!current) throw new Error("采购项不存在");
  await database.groceryItems.put({
    ...current,
    deletedAt: nowIso(),
    updatedAt: nowIso(),
  });
}
