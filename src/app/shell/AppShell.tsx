import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ensureDatabaseDefaults, db } from "../../db/database";
import { requestPersistentStorage } from "../../db/repository";
import { navigationGroups, navigationItems } from "./navigation";
import { Modal } from "../../shared/components/Modal";
import { QuickCaptureForm } from "../../features/inbox/QuickCaptureForm";
import { InboxPanel } from "../../features/inbox/InboxPanel";
import { SearchModal } from "../../features/search/SearchModal";
import { NavigationIcon } from "./NavigationIcon";

export function AppShell() {
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [initializationError, setInitializationError] = useState("");
  const location = useLocation();
  const inboxCount = useLiveQuery(
    () =>
      db.inbox
        .toArray()
        .then(
          (notes) =>
            notes.filter((note) => !note.deletedAt && !note.convertedAt).length,
        ),
    [],
    0,
  );
  const settings = useLiveQuery(() => db.settings.get("app-settings"), []);

  useEffect(() => {
    let active = true;
    ensureDatabaseDefaults()
      .then(async () => {
        const persisted = await requestPersistentStorage();
        const meta = await db.appMeta.get("app-meta");
        if (meta) {
          await db.appMeta.put({ ...meta, storagePersisted: persisted });
        }
      })
      .catch(() => {
        if (active) setInitializationError("本地数据库初始化失败，请检查浏览器存储权限。");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!quickCaptureOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQuickCaptureOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickCaptureOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!settings) return;
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.density = settings.density;
    document.documentElement.dataset.interfaceStyle =
      settings.interfaceStyle ?? "liquid";
  }, [settings]);

  const active =
    navigationItems.find((item) =>
      item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to),
    ) ?? navigationItems[0];
  const workspaceName = settings?.workspaceName?.trim() || "生活工作台";

  useEffect(() => {
    document.title = `${workspaceName} · ${active.label}`;
  }, [active.label, workspaceName]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">{workspaceName.slice(0, 1)}</span>
          <div>
            <strong>{workspaceName}</strong>
            <small>只在本机运行</small>
          </div>
        </div>
        <nav aria-label="主导航">
          {navigationGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-group-label">{group.label}</span>
              {group.items.map((item) => (
                <NavLink
                  className={({ isActive }) =>
                    `nav-link${isActive ? " active" : ""}`
                  }
                  end={item.to === "/"}
                  key={item.to}
                  to={item.to}
                >
                  <NavigationIcon icon={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="status-dot" />
          本地数据模式
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <span className="topbar-kicker">{workspaceName}</span>
            <h2>{active.label}</h2>
          </div>
          <div className="topbar-actions">
            <button
              className="quiet-button"
              type="button"
              aria-label="全局搜索"
              onClick={() => setSearchOpen(true)}
            >
              搜索
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="quiet-button"
              type="button"
              onClick={() => setInboxOpen(true)}
            >
              收件箱{inboxCount ? ` · ${inboxCount}` : ""}
            </button>
            <button
              className="primary-button"
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
            >
              快速备忘
            </button>
          </div>
        </header>

        {initializationError ? (
          <div className="error-banner" role="alert">
            {initializationError}
          </div>
        ) : null}

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <Modal
        open={quickCaptureOpen}
        title="快速备忘"
        onClose={() => setQuickCaptureOpen(false)}
      >
        <QuickCaptureForm compact onSaved={() => setQuickCaptureOpen(false)} />
      </Modal>

      <Modal open={inboxOpen} title="收件箱" onClose={() => setInboxOpen(false)}>
        <InboxPanel onConverted={() => setInboxOpen(false)} />
      </Modal>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
