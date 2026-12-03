import { db, type WorkbenchDatabase } from "../../db/database";
import {
  baseRecord,
  nowIso,
  type Game,
  type GameSession,
} from "../types";

export async function createGame(
  input: Pick<Game, "title"> &
    Partial<Pick<Game, "platform" | "status" | "priority">>,
  database: WorkbenchDatabase = db,
) {
  const game: Game = {
    ...baseRecord(),
    title: input.title.trim(),
    platform: input.platform ?? "",
    status: input.status ?? "backlog",
    priority: input.priority ?? 3,
    progress: "",
    rating: null,
    notes: "",
    nextToPlay: false,
    completedAt: null,
  };
  await database.games.add(game);
  return game;
}

export async function updateGame(
  id: string,
  changes: Partial<Game>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.games.get(id);
  if (!current) throw new Error("游戏不存在");
  const updated: Game = {
    ...current,
    ...changes,
    id,
    updatedAt: nowIso(),
    completedAt:
      changes.status === "completed"
        ? current.completedAt ?? nowIso()
        : changes.status
          ? null
          : current.completedAt,
  };
  await database.games.put(updated);
  return updated;
}

export async function setNextGameToPlay(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction("rw", database.games, async () => {
    const current = await database.games.get(id);
    if (!current) throw new Error("游戏不存在");
    const all = await database.games.toArray();
    const nextState = !current.nextToPlay;
    await database.games.bulkPut(
      all.map((game) => ({
        ...game,
        nextToPlay: game.id === id ? nextState : false,
        updatedAt: game.nextToPlay !== (game.id === id ? nextState : false)
          ? nowIso()
          : game.updatedAt,
      })),
    );
    return { nextState };
  });
}

export async function addGameSession(
  gameId: string,
  input: Pick<GameSession, "minutes"> & Partial<Pick<GameSession, "notes">>,
  database: WorkbenchDatabase = db,
) {
  const current = await database.games.get(gameId);
  if (!current) throw new Error("游戏不存在");
  const session: GameSession = {
    ...baseRecord(),
    gameId,
    playedAt: nowIso(),
    minutes: input.minutes,
    notes: input.notes ?? "",
  };
  await database.transaction("rw", database.games, database.gameSessions, async () => {
    await database.gameSessions.add(session);
    await database.games.put({
      ...current,
      status: current.status === "wishlist" ? "backlog" : "playing",
      updatedAt: nowIso(),
    });
  });
  return session;
}

export async function deleteGame(
  id: string,
  database: WorkbenchDatabase = db,
) {
  return database.transaction(
    "rw",
    database.games,
    database.gameSessions,
    async () => {
      const current = await database.games.get(id);
      if (!current) throw new Error("游戏不存在");
      const at = nowIso();
      const sessions = await database.gameSessions
        .where("gameId")
        .equals(id)
        .toArray();
      await database.games.put({ ...current, deletedAt: at, updatedAt: at });
      await database.gameSessions.bulkPut(
        sessions.map((session) => ({
          ...session,
          deletedAt: at,
          updatedAt: at,
        })),
      );
    },
  );
}
