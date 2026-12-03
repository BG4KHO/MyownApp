import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "../../db/database";
import { dateKeyFromDate } from "../../domain/dates";
import {
  addReadingNote,
  createReadingBook,
  deleteReadingBook,
  deleteReadingNote,
  readingProgress,
  readingStatusLabels,
  recordReadingProgress,
  updateReadingBook,
} from "../../domain/reading/service";
import { buildReadingStatistics } from "../../domain/reading/statistics";
import type { ReadingBook, ReadingStatus } from "../../domain/types";
import { useAutoSave } from "../../shared/hooks/useAutoSave";
import { DeleteAction } from "../../shared/components/DeleteAction";
import { Drawer } from "../../shared/components/Drawer";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";
import { PageHeader } from "../../shared/components/PageHeader";
import { SaveStatus } from "../../shared/components/SaveStatus";
import { useToast } from "../../shared/components/ToastProvider";

function ReadingBookEditor({
  book,
  onClose,
}: {
  book: ReadingBook;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(book);
  const [toPage, setToPage] = useState("");
  const [minutes, setMinutes] = useState("");
  const [progressNote, setProgressNote] = useState("");
  const [notePage, setNotePage] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [quote, setQuote] = useState(false);
  const { notify } = useToast();
  const liveBook = useLiveQuery(
    () => db.readingBooks.get(book.id).then((row) => row ?? book),
    [book.id],
    book,
  );
  const progressEntries = useLiveQuery(
    () =>
      db.readingProgress
        .where("bookId")
        .equals(book.id)
        .toArray()
        .then((rows) =>
          rows
            .filter((row) => !row.deletedAt)
            .sort((a, b) => b.date.localeCompare(a.date)),
        ),
    [book.id],
    [],
  );
  const notes = useLiveQuery(
    () =>
      db.readingNotes
        .where("bookId")
        .equals(book.id)
        .toArray()
        .then((rows) =>
          rows
            .filter((row) => !row.deletedAt)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        ),
    [book.id],
    [],
  );
  const autoSave = useAutoSave({
    value: draft,
    onSave: async (value) => {
      await updateReadingBook(value.id, {
        title: value.title,
        author: value.author,
        category: value.category,
        totalPages: value.totalPages,
        rating: value.rating,
        review: value.review,
      });
    },
  });
  const progress = readingProgress(liveBook);
  const closeDrawer = () => {
    void autoSave.flush().finally(onClose);
  };
  const setField = <K extends keyof ReadingBook>(
    key: K,
    value: ReadingBook[K],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const saveProgress = async () => {
    if (toPage === "") return;
    await recordReadingProgress(book.id, {
      date: dateKeyFromDate(new Date()),
      toPage: Number(toPage),
      minutes: Number(minutes || 0),
      note: progressNote,
    });
    setToPage("");
    setMinutes("");
    setProgressNote("");
    notify({ message: "阅读进度已记录" });
  };

  const saveNote = async () => {
    if (!noteContent.trim()) return;
    await addReadingNote(book.id, {
      page: notePage ? Number(notePage) : null,
      content: noteContent,
      quote,
    });
    setNotePage("");
    setNoteContent("");
    setQuote(false);
  };

  return (
    <Drawer open title={liveBook.title} onClose={closeDrawer}>
      <div className="drawer-toolbar">
        <SaveStatus state={autoSave.state} />
        <DeleteAction
          description="书籍、阅读进度记录和全部笔记都会移入回收站。"
          targetName={liveBook.title}
          onDelete={() => deleteReadingBook(book.id)}
          onDeleted={onClose}
        />
      </div>

      <div className="reading-progress-hero">
        <div>
          <span>当前进度</span>
          <strong>{progress.toFixed(0)}%</strong>
        </div>
        <div className="progress-track">
          <i style={{ width: `${progress}%` }} />
        </div>
        <small>
          {liveBook.currentPage} / {liveBook.totalPages || "?"} 页 ·{" "}
          {readingStatusLabels[liveBook.status]}
        </small>
      </div>

      <div className="form-grid">
        <label className="field span-2">
          书名
          <input value={draft.title} onChange={(event) => setField("title", event.target.value)} />
        </label>
        <label className="field">
          作者
          <input value={draft.author} onChange={(event) => setField("author", event.target.value)} />
        </label>
        <label className="field">
          分类
          <input value={draft.category} onChange={(event) => setField("category", event.target.value)} />
        </label>
        <label className="field">
          总页数
          <input
            min="0"
            type="number"
            value={draft.totalPages}
            onChange={(event) => setField("totalPages", Number(event.target.value))}
          />
        </label>
        <label className="field">
          阅读状态
          <select
            value={liveBook.status}
            onChange={(event) => {
              const status = event.target.value as ReadingStatus;
              setField("status", status);
              void updateReadingBook(book.id, { status });
            }}
          >
            {Object.entries(readingStatusLabels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field span-2">
          读后感
          <textarea
            rows={5}
            value={draft.review}
            onChange={(event) => setField("review", event.target.value)}
          />
        </label>
      </div>

      <section className="reading-section">
        <header>
          <h3>记录阅读进度</h3>
        </header>
        <div className="form-grid">
          <label className="field">
            读到第几页
            <input
              min={liveBook.currentPage}
              type="number"
              value={toPage}
              onChange={(event) => setToPage(event.target.value)}
            />
          </label>
          <label className="field">
            阅读分钟
            <input
              min="0"
              type="number"
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
            />
          </label>
          <label className="field span-2">
            本次备注
            <input value={progressNote} onChange={(event) => setProgressNote(event.target.value)} />
          </label>
        </div>
        <button className="primary-button" disabled={toPage === ""} onClick={() => void saveProgress()}>
          记录本次进度
        </button>
        <div className="reading-history">
          {progressEntries.map((entry) => (
            <div key={entry.id}>
              <time>{entry.date}</time>
              <span>
                {entry.fromPage} → {entry.toPage} 页
              </span>
              <small>{entry.minutes ? `${entry.minutes} 分钟` : entry.note}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="reading-section">
        <header>
          <h3>读书笔记</h3>
          <span>{notes.length} 条</span>
        </header>
        <div className="note-composer">
          <input
            aria-label="笔记页码"
            placeholder="页码"
            type="number"
            value={notePage}
            onChange={(event) => setNotePage(event.target.value)}
          />
          <textarea
            aria-label="读书笔记内容"
            placeholder="摘录或记录想法…"
            rows={3}
            value={noteContent}
            onChange={(event) => setNoteContent(event.target.value)}
          />
          <label className="checkbox-label">
            <input checked={quote} onChange={(event) => setQuote(event.target.checked)} type="checkbox" />
            标记为摘录
          </label>
          <button className="primary-button" disabled={!noteContent.trim()} onClick={() => void saveNote()}>
            添加笔记
          </button>
        </div>
        <div className="reading-note-list">
          {notes.map((note) => (
            <article key={note.id}>
              <div>
                {note.page ? <span>P.{note.page}</span> : null}
                {note.quote ? <span className="quote-badge">摘录</span> : null}
              </div>
              <p>{note.content}</p>
              <DeleteAction
                compact
                targetName="这条阅读笔记"
                onDelete={() => deleteReadingNote(note.id)}
              />
            </article>
          ))}
          {!notes.length ? <p className="muted">还没有笔记。</p> : null}
        </div>
      </section>
    </Drawer>
  );
}

export function ReadingPage() {
  const [filter, setFilter] = useState<"all" | ReadingStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] = useState<ReadingBook | null>(
    null,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [totalPages, setTotalPages] = useState("");
  const { notify } = useToast();

  const books = useLiveQuery(
    () =>
      db.readingBooks
        .toArray()
        .then((rows) =>
          rows
            .filter((row) => !row.deletedAt)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        ),
    [],
    [],
  );
  const progress = useLiveQuery(
    () =>
      db.readingProgress
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const notes = useLiveQuery(
    () =>
      db.readingNotes
        .toArray()
        .then((rows) => rows.filter((row) => !row.deletedAt)),
    [],
    [],
  );
  const statistics = buildReadingStatistics(books, progress, notes);
  const visibleBooks = books.filter(
    (book) => filter === "all" || book.status === filter,
  );
  const selectedBook =
    books.find((book) => book.id === selectedId) ??
    (selectedSnapshot?.id === selectedId ? selectedSnapshot : null);

  const create = async () => {
    if (!title.trim()) return;
    const book = await createReadingBook({
      title,
      author,
      category,
      totalPages: Number(totalPages || 0),
    });
    setTitle("");
    setAuthor("");
    setCategory("");
    setTotalPages("");
    setCreateOpen(false);
    setSelectedId(book.id);
    setSelectedSnapshot(book);
    notify({ message: "书籍已加入书架" });
  };
  const maxMonthPages = Math.max(1, ...statistics.monthlyPages.map((item) => item.pages));

  return (
    <>
      <PageHeader
        eyebrow="READ"
        title="阅读"
        description="管理书架、阅读进度和读书笔记，把阅读过程沉淀为长期数据。"
        actions={
          <button className="primary-button" onClick={() => setCreateOpen(true)}>
            添加书籍
          </button>
        }
      />

      <div className="reading-kpis">
        <article><span>书架</span><strong>{statistics.totalBooks}</strong></article>
        <article><span>在读</span><strong>{statistics.readingBooks}</strong></article>
        <article><span>已读完</span><strong>{statistics.finishedBooks}</strong></article>
        <article><span>累计阅读</span><strong>{statistics.pagesRead}<small> 页</small></strong></article>
        <article><span>笔记</span><strong>{statistics.noteCount}</strong></article>
      </div>

      <section className="reading-chart-panel">
        <header>
          <div>
            <span className="eyebrow">READING PULSE</span>
            <h2>近六个月阅读页数</h2>
          </div>
        </header>
        <div className="reading-month-chart">
          {statistics.monthlyPages.map((item) => (
            <div key={item.month}>
              <span className="reading-bar" style={{ height: `${Math.max(4, (item.pages / maxMonthPages) * 90)}px` }} />
              <strong>{item.pages}</strong>
              <small>{item.month.slice(5)} 月</small>
            </div>
          ))}
        </div>
      </section>

      <div className="module-toolbar">
        <div className="segmented">
          <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>
            全部
          </button>
          {(Object.keys(readingStatusLabels) as ReadingStatus[]).map((status) => (
            <button
              className={filter === status ? "active" : ""}
              key={status}
              onClick={() => setFilter(status)}
              type="button"
            >
              {readingStatusLabels[status]}
            </button>
          ))}
        </div>
        <span className="muted">{visibleBooks.length} 本</span>
      </div>

      {visibleBooks.length ? (
        <div className="reading-grid">
          {visibleBooks.map((book, index) => (
            <button
              className={`reading-book tone-${(index % 4) + 1}`}
              key={book.id}
              onClick={() => {
                setSelectedId(book.id);
                setSelectedSnapshot(book);
              }}
              type="button"
            >
              <div>
                <span>{readingStatusLabels[book.status]}</span>
                <small>{book.category || "未分类"}</small>
              </div>
              <strong>{book.title}</strong>
              <p>{book.author || "未知作者"}</p>
              <div className="progress-track">
                <i style={{ width: `${readingProgress(book)}%` }} />
              </div>
              <footer>
                <span>{readingProgress(book).toFixed(0)}%</span>
                <span>{book.currentPage} / {book.totalPages || "?"} 页</span>
              </footer>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          title="书架还是空的"
          description="添加正在读、想读或已经读完的书。"
          action={<button className="primary-button" onClick={() => setCreateOpen(true)}>添加第一本书</button>}
        />
      )}

      <Modal open={createOpen} title="添加书籍" onClose={() => setCreateOpen(false)}>
        <div className="form-grid">
          <label className="field span-2">书名<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="field">作者<input value={author} onChange={(event) => setAuthor(event.target.value)} /></label>
          <label className="field">分类<input value={category} onChange={(event) => setCategory(event.target.value)} /></label>
          <label className="field">总页数<input min="0" type="number" value={totalPages} onChange={(event) => setTotalPages(event.target.value)} /></label>
        </div>
        <div className="modal-actions">
          <button className="quiet-button" onClick={() => setCreateOpen(false)}>取消</button>
          <button className="primary-button" disabled={!title.trim()} onClick={() => void create()}>添加</button>
        </div>
      </Modal>

      {selectedBook ? (
        <ReadingBookEditor
          book={selectedBook}
          key={selectedBook.id}
          onClose={() => {
            setSelectedId(null);
            setSelectedSnapshot(null);
          }}
        />
      ) : null}
    </>
  );
}
