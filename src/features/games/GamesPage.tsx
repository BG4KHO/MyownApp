import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../../db/database";
import {
  addGameSession,
  createGame,
  deleteGame,
  setNextGameToPlay,
  updateGame,
} from "../../domain/games/service";
import type { Game } from "../../domain/types";
import { useAutoSave } from "../../shared/hooks/useAutoSave";
import { Drawer } from "../../shared/components/Drawer";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { SaveStatus } from "../../shared/components/SaveStatus";
import { useToast } from "../../shared/components/ToastProvider";

const statusLabels: Record<Game["status"], string> = {
  backlog: "想玩",
  playing: "进行中",
  completed: "已通关",
  paused: "已搁置",
  wishlist: "愿望清单",
};

function GameEditor({ game, onClose }: { game: Game; onClose: () => void }) {
  const [draft, setDraft] = useState(game);
  const [minutes, setMinutes] = useState("60");
  const [sessionNotes, setSessionNotes] = useState("");
  const autoSave = useAutoSave({
    value: draft,
    onSave: async (value) => {
      await updateGame(value.id, value);
    },
  });
  const { notify } = useToast();
  const sessions = useLiveQuery(
    () =>
      db.gameSessions
        .where("gameId")
        .equals(game.id)
        .toArray()
        .then((rows) =>
          rows
            .filter((row) => !row.deletedAt)
            .sort((a, b) => b.playedAt.localeCompare(a.playedAt)),
        ),
    [game.id],
    [],
  );

  const setField = <K extends keyof Game>(key: K, value: Game[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const closeDrawer = () => {
    void autoSave.flush().finally(onClose);
  };

  return (
    <Drawer open title={game.title} onClose={closeDrawer}>
      <div className="drawer-toolbar">
        <SaveStatus state={autoSave.state} />
        <div className="inline-actions">
          <button
            className={draft.nextToPlay ? "primary-button" : "quiet-button"}
            onClick={() => {
              void setNextGameToPlay(game.id).then(({ nextState }) => {
                setDraft((current) => ({ ...current, nextToPlay: nextState }));
                notify({ message: nextState ? "已标记下一次继续玩" : "已取消标记" });
              });
            }}
            type="button"
          >
            {draft.nextToPlay ? "下一次玩它" : "标记下一款"}
          </button>
          <DeleteAction
            targetName={game.title}
            onDelete={() => deleteGame(game.id)}
            onDeleted={onClose}
          />
        </div>
      </div>
      <div className="form-grid">
        <label className="field span-2">
          游戏名称
          <input value={draft.title} onChange={(event) => setField("title", event.target.value)} />
        </label>
        <label className="field">
          平台
          <input value={draft.platform} onChange={(event) => setField("platform", event.target.value)} />
        </label>
        <label className="field">
          状态
          <select
            value={draft.status}
            onChange={(event) => setField("status", event.target.value as Game["status"])}
          >
            {Object.entries(statusLabels).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          想玩优先级
          <input
            type="number"
            min="1"
            max="5"
            value={draft.priority}
            onChange={(event) => setField("priority", Number(event.target.value))}
          />
        </label>
        <label className="field">
          评分
          <input
            type="number"
            min="0"
            max="10"
            step="0.5"
            value={draft.rating ?? ""}
            onChange={(event) =>
              setField("rating", event.target.value ? Number(event.target.value) : null)
            }
          />
        </label>
        <label className="field span-2">
          当前进度与下一步
          <textarea rows={3} value={draft.progress} onChange={(event) => setField("progress", event.target.value)} />
        </label>
        <label className="field span-2">
          体验与成就备注
          <textarea rows={5} value={draft.notes} onChange={(event) => setField("notes", event.target.value)} />
        </label>
      </div>

      <div className="set-entry play-entry">
        <label className="field">
          本次游玩分钟
          <input type="number" min="1" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </label>
        <label className="field span-2">
          游玩备注
          <input value={sessionNotes} onChange={(event) => setSessionNotes(event.target.value)} />
        </label>
        <button
          className="primary-button"
          onClick={() =>
            void addGameSession(game.id, {
              minutes: Number(minutes),
              notes: sessionNotes,
            }).then(() => {
              setSessionNotes("");
              setDraft((current) => ({
                ...current,
                status: current.status === "wishlist" ? "backlog" : "playing",
              }));
              notify({ message: "游玩记录已添加" });
            })
          }
        >
          记录游玩
        </button>
      </div>

      <div className="set-list">
        <h3>游玩记录</h3>
        {sessions?.map((session) => (
          <div className="record-row static" key={session.id}>
            <time>{new Date(session.playedAt).toLocaleDateString("zh-CN")}</time>
            <strong>{session.notes || "游玩记录"}</strong>
            <span>{session.minutes} 分钟</span>
          </div>
        ))}
        {!sessions?.length ? <p className="muted">还没有游玩记录。</p> : null}
      </div>
    </Drawer>
  );
}

export function GamesPage() {
  const [filter, setFilter] = useState<"all" | Game["status"]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState("");
  const [status, setStatus] = useState<Game["status"]>("backlog");
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const games = useLiveQuery(
    () =>
      db.games
        .toArray()
        .then((rows) =>
          rows
            .filter((row) => !row.deletedAt && !row.archivedAt)
            .sort((a, b) => {
              if (a.nextToPlay !== b.nextToPlay) return a.nextToPlay ? -1 : 1;
              return a.priority - b.priority;
            }),
        ),
    [],
    [],
  );
  const selected = games.find(
    (game) => game.id === selectedId || game.id === searchParams.get("game"),
  );
  const visible = games.filter((game) => filter === "all" || game.status === filter);

  const create = async () => {
    if (!title.trim()) return;
    await createGame({ title, platform, status });
    setTitle("");
    setPlatform("");
    setStatus("backlog");
    setCreateOpen(false);
    notify({ message: "游戏已加入库" });
  };

  return (
    <>
      <PageHeader
        eyebrow="PLAY"
        title="游戏娱乐"
        description="管理想玩、正在玩和已经体验过的游戏，而不是把游戏变成任务。"
        actions={<button className="primary-button" onClick={() => setCreateOpen(true)}>添加游戏</button>}
      />
      <div className="module-toolbar">
        <div className="segmented">
          <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>全部</button>
          {Object.entries(statusLabels).map(([id, label]) => (
            <button
              className={filter === id ? "active" : ""}
              key={id}
              onClick={() => setFilter(id as Game["status"])}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <span className="muted">{games.length} 款游戏</span>
      </div>

      {visible.length ? (
        <div className="game-grid">
          {visible.map((game, index) => (
            <button
              className={`game-card tone-${(index % 5) + 1}`}
              key={game.id}
              onClick={() => setSelectedId(game.id)}
              type="button"
            >
              <div>
                <span>{statusLabels[game.status]}</span>
                {game.nextToPlay ? <small>下一次玩它</small> : null}
              </div>
              <strong>{game.title}</strong>
              <p>{game.platform || "未填写平台"}</p>
              <footer>
                <span>{game.rating ? `${game.rating} 分` : "未评分"}</span>
                <span>优先级 {game.priority}</span>
              </footer>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          title={filter === "all" ? "游戏库还是空的" : "当前状态没有游戏"}
          description="添加一款想玩的游戏，或切换其他状态。"
          action={<button className="primary-button" onClick={() => setCreateOpen(true)}>添加游戏</button>}
        />
      )}

      <Modal open={createOpen} title="添加游戏" onClose={() => setCreateOpen(false)}>
        <div className="form-grid">
          <label className="field span-2">游戏名称<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="field">平台<input value={platform} onChange={(event) => setPlatform(event.target.value)} /></label>
          <label className="field">状态<select value={status} onChange={(event) => setStatus(event.target.value as Game["status"])}>{Object.entries(statusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setCreateOpen(false)}>取消</button>
          <button className="primary-button" disabled={!title.trim()} onClick={() => void create()}>添加</button>
        </div>
      </Modal>

      {selected ? (
        <GameEditor
          game={selected}
          key={selected.id}
          onClose={() => {
            setSelectedId(null);
            setSearchParams({}, { replace: true });
          }}
        />
      ) : null}
    </>
  );
}
