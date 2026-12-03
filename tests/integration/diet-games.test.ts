import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db, ensureDatabaseDefaults } from "../../src/db/database";
import {
  addWater,
  createMealEntry,
  createRecipe,
  generateGroceryList,
  toggleGroceryPurchased,
} from "../../src/domain/diet/service";
import {
  addGameSession,
  createGame,
  setNextGameToPlay,
} from "../../src/domain/games/service";

beforeEach(async () => {
  await db.delete();
  await db.open();
  await ensureDatabaseDefaults();
});

afterEach(async () => {
  await db.delete();
});

describe("diet workflow", () => {
  it("generates a de-duplicated grocery list and persists shopping state", async () => {
    const recipe = await createRecipe({
      name: "番茄鸡蛋",
      ingredients: "番茄\n鸡蛋\n盐",
    });
    await createMealEntry("2026-12-01", "lunch", {
      title: "番茄鸡蛋",
      recipeId: recipe.id,
    });
    await createMealEntry("2026-12-02", "dinner", {
      title: "番茄鸡蛋",
      recipeId: recipe.id,
    });

    await generateGroceryList("2026-12-01", [
      "2026-12-01",
      "2026-12-02",
    ]);
    await generateGroceryList("2026-12-01", [
      "2026-12-01",
      "2026-12-02",
    ]);
    const groceries = await db.groceryItems.toArray();
    expect(groceries).toHaveLength(3);
    expect(new Set(groceries.map((item) => item.name))).toEqual(
      new Set(["番茄", "鸡蛋", "盐"]),
    );

    await toggleGroceryPurchased(groceries[0].id);
    expect((await db.groceryItems.get(groceries[0].id))?.purchased).toBe(true);

    await addWater("2026-12-03", 250);
    expect((await db.waterLogs.toArray())[0].amountMl).toBe(250);
  });
});

describe("games workflow", () => {
  it("keeps one next game and records play sessions", async () => {
    const first = await createGame({ title: "游戏一", platform: "PC" });
    const second = await createGame({ title: "游戏二", platform: "Switch" });

    await setNextGameToPlay(first.id);
    await setNextGameToPlay(second.id);
    expect(await db.games.filter((game) => game.nextToPlay).count()).toBe(1);
    expect((await db.games.get(second.id))?.nextToPlay).toBe(true);

    await addGameSession(second.id, { minutes: 90, notes: "推进第三章" });
    expect((await db.games.get(second.id))?.status).toBe("playing");
    expect(await db.gameSessions.count()).toBe(1);
  });
});
