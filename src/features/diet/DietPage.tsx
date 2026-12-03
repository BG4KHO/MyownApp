import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "../../db/database";
import { monthKeyFromDate } from "../../domain/calendar";
import { addDays, dateKeyFromDate } from "../../domain/dates";
import {
  addWater,
  createMealEntry,
  createRecipe,
  deleteGroceryItem,
  deleteRecipe,
  generateGroceryList,
  toggleGroceryPurchased,
  toggleMealConsumed,
  updateMealEntry,
} from "../../domain/diet/service";
import type { MealEntry, MealType } from "../../domain/types";
import { EmptyState } from "../../shared/components/EmptyState";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { useToast } from "../../shared/components/ToastProvider";
import { DietCalendar } from "./DietCalendar";

const meals: Array<{ id: MealType; label: string }> = [
  { id: "breakfast", label: "早餐" },
  { id: "lunch", label: "午餐" },
  { id: "dinner", label: "晚餐" },
  { id: "snack", label: "加餐" },
];

function getWeekStart(today = dateKeyFromDate(new Date())) {
  const date = new Date(`${today}T12:00:00`);
  const offset = (date.getDay() + 6) % 7;
  return addDays(today, -offset);
}

export function DietPage() {
  const today = dateKeyFromDate(new Date());
  const weekStart = getWeekStart(today);
  const weekDates = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );
  const [tab, setTab] = useState<
    "calendar" | "week" | "today" | "recipes" | "shopping"
  >("calendar");
  const [calendarMonth, setCalendarMonth] = useState(monthKeyFromDate());
  const [mealEditor, setMealEditor] = useState<{
    date: string;
    mealType: MealType;
    entry?: MealEntry;
  } | null>(null);
  const [mealTitle, setMealTitle] = useState("");
  const [recipeId, setRecipeId] = useState("");
  const [location, setLocation] = useState<MealEntry["location"]>("home");
  const [recipeModal, setRecipeModal] = useState(false);
  const [recipeName, setRecipeName] = useState("");
  const [recipeIngredients, setRecipeIngredients] = useState("");
  const { notify } = useToast();

  const allMeals = useLiveQuery(
    () =>
      db.mealEntries
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const recipes = useLiveQuery(
    () => db.recipes.toArray().then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const groceries = useLiveQuery(
    () =>
      db.groceryItems
        .where("sourceWeek")
        .equals(weekStart)
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt)),
    [weekStart],
    [],
  );
  const allWaters = useLiveQuery(
    () =>
      db.waterLogs
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const waters = allWaters.filter((log) => log.date === today);
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);
  const waterTotal = waters.reduce((sum, log) => sum + log.amountMl, 0);

  const openMeal = (
    date: string,
    mealType: MealType,
    entry?: MealEntry,
  ) => {
    setMealEditor({ date, mealType, entry });
    setMealTitle(entry?.title ?? "");
    setRecipeId(entry?.recipeId ?? "");
    setLocation(entry?.location ?? "home");
  };

  const saveMeal = async () => {
    if (!mealEditor || !mealTitle.trim()) return;
    if (mealEditor.entry) {
      await updateMealEntry(mealEditor.entry.id, {
        title: mealTitle,
        recipeId: recipeId || null,
        location,
      });
    } else {
      await createMealEntry(mealEditor.date, mealEditor.mealType, {
        title: mealTitle,
        recipeId: recipeId || null,
        location,
      });
    }
    setMealEditor(null);
    notify({ message: "餐食已保存" });
  };

  const removeMeal = async () => {
    if (!mealEditor?.entry) return;
    await updateMealEntry(mealEditor.entry.id, {
      deletedAt: new Date().toISOString(),
    });
    setMealEditor(null);
  };

  const createNewRecipe = async () => {
    if (!recipeName.trim()) return;
    await createRecipe({
      name: recipeName,
      ingredients: recipeIngredients,
    });
    setRecipeName("");
    setRecipeIngredients("");
    setRecipeModal(false);
  };

  const saveSettings = async (key: "preferences" | "allergies", value: string) => {
    if (!settings) return;
    await db.settings.put({
      ...settings,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const renderMealCell = (date: string, mealType: MealType) => {
    const entries = allMeals.filter(
      (entry) => entry.date === date && entry.mealType === mealType,
    );
    const mealLabel =
      meals.find((meal) => meal.id === mealType)?.label ?? mealType;
    return (
      <div className="meal-cell">
        <button
          aria-label={`${date} ${mealLabel} 添加餐食`}
          className="meal-add"
          onClick={() => openMeal(date, mealType)}
          type="button"
        >
          +
        </button>
        {entries.map((entry) => (
          <button
            className={`meal-entry${entry.consumedAt ? " consumed" : ""}`}
            key={entry.id}
            onClick={() => openMeal(date, mealType, entry)}
            type="button"
          >
            {entry.title}
            <small>{entry.location === "home" ? "在家" : "外出"}</small>
          </button>
        ))}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="NOURISH"
        title="饮食计划"
        description="先安排吃什么，再把一周餐食转换成实际可执行的采购清单。"
        actions={
          <div className="water-widget">
            <span>今日饮水 {waterTotal} ml</span>
            <button
              className="quiet-button"
              onClick={() =>
                void addWater(today, 250).then(() =>
                  notify({ message: "已记录 250ml" }),
                )
              }
            >
              +250ml
            </button>
          </div>
        }
      />

      <div className="module-toolbar">
        <div className="segmented">
          {[
            ["calendar", "饮食日历"],
            ["week", "本周餐单"],
            ["today", "今日饮食"],
            ["recipes", "食谱与偏好"],
            ["shopping", "采购清单"],
          ].map(([id, label]) => (
            <button
              className={tab === id ? "active" : ""}
              key={id}
              onClick={() => setTab(id as typeof tab)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        {tab === "shopping" ? (
          <button
            className="primary-button"
            onClick={() =>
              void generateGroceryList(weekStart, weekDates).then((items) =>
                notify({ message: `新增 ${items.length} 个采购项` }),
              )
            }
          >
            从本周餐单生成
          </button>
        ) : tab === "recipes" ? (
          <button className="primary-button" onClick={() => setRecipeModal(true)}>
            新建食谱
          </button>
        ) : null}
      </div>

      {tab === "calendar" ? (
        <DietCalendar
          meals={allMeals}
          month={calendarMonth}
          onMonthChange={setCalendarMonth}
          waters={allWaters}
        />
      ) : tab === "week" || tab === "today" ? (
        <div className={`meal-plan${tab === "today" ? " day-view" : ""}`}>
          {(tab === "week" ? weekDates : [today]).map((date) => (
            <section className="meal-day" key={date}>
              <header>
                <strong>
                  {new Intl.DateTimeFormat("zh-CN", {
                    month: "numeric",
                    day: "numeric",
                    weekday: "short",
                  }).format(new Date(`${date}T12:00:00`))}
                </strong>
                {date === today ? <span>今天</span> : null}
              </header>
              {meals.map((meal) => {
                const entries = allMeals.filter(
                  (entry) => entry.date === date && entry.mealType === meal.id,
                );
                return (
                  <div className="meal-slot" key={meal.id}>
                    <div>
                      <span>{meal.label}</span>
                      {entries.length ? (
                        <button
                          className="meal-check"
                          onClick={() => void toggleMealConsumed(entries[0].id)}
                          type="button"
                        >
                          {entries.every((entry) => entry.consumedAt) ? "✓" : "○"}
                        </button>
                      ) : null}
                    </div>
                    {renderMealCell(date, meal.id)}
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      ) : tab === "recipes" ? (
        <div className="recipes-layout">
          <div className="card-grid">
            {recipes.map((recipe) => (
              <article className="content-tile" key={recipe.id}>
                <span>本地食谱</span>
                <strong>{recipe.name}</strong>
                <p>{recipe.ingredients || "尚未填写食材"}</p>
              <div className="tile-actions">
                <DeleteAction
                  compact
                  targetName={recipe.name}
                  onDelete={() => deleteRecipe(recipe.id)}
                />
              </div>
              </article>
            ))}
            {!recipes.length ? (
              <EmptyState
                title="还没有食谱"
                description="把常做菜建立为食谱，之后可以生成采购清单。"
              />
            ) : null}
          </div>
          <div className="surface-panel form-grid">
            <label className="field span-2">
              饮食偏好
              <textarea
                defaultValue={settings?.preferences ?? ""}
                onBlur={(event) => void saveSettings("preferences", event.target.value)}
                rows={4}
              />
            </label>
            <label className="field span-2">
              忌口
              <textarea
                defaultValue={settings?.allergies ?? ""}
                onBlur={(event) => void saveSettings("allergies", event.target.value)}
                rows={4}
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="surface-panel">
          {groceries.length ? (
            <div className="grocery-list">
              {groceries.map((item) => (
                <div className="grocery-row" key={item.id}>
                  <label>
                    <input
                      checked={item.purchased}
                      onChange={() => void toggleGroceryPurchased(item.id)}
                      type="checkbox"
                    />
                    <span>{item.name}</span>
                    <small>{item.quantity}</small>
                  </label>
                  <DeleteAction
                    compact
                    targetName={item.name}
                    onDelete={() => deleteGroceryItem(item.id)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="采购清单还是空的"
              description="为本周餐食关联食谱后，可以生成食材采购项。"
            />
          )}
        </div>
      )}

      <Modal
        open={Boolean(mealEditor)}
        title={mealEditor?.entry ? "编辑餐食" : "添加餐食"}
        onClose={() => setMealEditor(null)}
      >
        <div className="form-grid">
          <label className="field span-2">
            餐食内容
            <input
              autoFocus
              value={mealTitle}
              onChange={(event) => setMealTitle(event.target.value)}
            />
          </label>
          <label className="field">
            关联食谱
            <select value={recipeId} onChange={(event) => setRecipeId(event.target.value)}>
              <option value="">不关联</option>
              {recipes.map((recipe) => (
                <option key={recipe.id} value={recipe.id}>
                  {recipe.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            用餐地点
            <select
              value={location}
              onChange={(event) =>
                setLocation(event.target.value as MealEntry["location"])
              }
            >
              <option value="home">在家</option>
              <option value="out">外出</option>
            </select>
          </label>
        </div>
        <div className="modal-actions">
          {mealEditor?.entry ? (
            <button className="danger-button" onClick={() => void removeMeal()}>
              删除
            </button>
          ) : null}
          <button className="quiet-button" onClick={() => setMealEditor(null)}>
            取消
          </button>
          <button className="primary-button" disabled={!mealTitle.trim()} onClick={() => void saveMeal()}>
            保存
          </button>
        </div>
      </Modal>

      <Modal open={recipeModal} title="新建食谱" onClose={() => setRecipeModal(false)}>
        <div className="form-grid">
          <label className="field span-2">
            食谱名称
            <input autoFocus value={recipeName} onChange={(event) => setRecipeName(event.target.value)} />
          </label>
          <label className="field span-2">
            食材，每行一个
            <textarea rows={7} value={recipeIngredients} onChange={(event) => setRecipeIngredients(event.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setRecipeModal(false)}>取消</button>
          <button className="primary-button" disabled={!recipeName.trim()} onClick={() => void createNewRecipe()}>创建</button>
        </div>
      </Modal>
    </>
  );
}
