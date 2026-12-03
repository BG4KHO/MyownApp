import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { searchAll, type SearchResult } from "../../domain/search/service";
import { EmptyState } from "../../shared/components/EmptyState";
import { Modal } from "../../shared/components/Modal";

export function SearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const navigate = useNavigate();
  const results = useLiveQuery(
    () => searchAll(keyword, includeArchived),
    [keyword, includeArchived],
    [],
  );
  const grouped = results.reduce<Record<string, SearchResult[]>>(
    (groups, result) => {
      (groups[result.module] ??= []).push(result);
      return groups;
    },
    {},
  );

  return (
    <Modal open={open} title="全局搜索" onClose={onClose}>
      <input
        aria-label="搜索所有记录"
        autoFocus
        className="search-input"
        onChange={(event) => setKeyword(event.target.value)}
        placeholder="搜索内容、项目、客户、训练或游戏…"
        value={keyword}
      />
      <label className="archive-toggle">
        <input
          checked={includeArchived}
          onChange={(event) => setIncludeArchived(event.target.checked)}
          type="checkbox"
        />
        包含归档记录
      </label>
      {keyword && results.length ? (
        <div className="search-results">
          {Object.entries(grouped).map(([module, moduleResults]) => (
            <section key={module}>
              <h3>{module}</h3>
              {moduleResults.map((result) => (
                <button
                  key={`${result.module}-${result.id}`}
                  onClick={() => {
                    navigate(result.path);
                    onClose();
                  }}
                  type="button"
                >
                  <strong>{result.title}</strong>
                  <span>{result.subtitle}</span>
                </button>
              ))}
            </section>
          ))}
        </div>
      ) : keyword ? (
        <EmptyState title="没有匹配结果" description="尝试更短的关键词。" />
      ) : (
        <p className="muted">输入关键词后会在本机数据中搜索。</p>
      )}
    </Modal>
  );
}
