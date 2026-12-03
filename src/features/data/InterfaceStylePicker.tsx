import type { InterfaceStyle } from "../../domain/types";

const interfaceStyles: Array<{
  id: InterfaceStyle;
  name: string;
  description: string;
}> = [
  {
    id: "liquid",
    name: "Liquid Glass",
    description: "环境色、透明材质与柔和层级",
  },
  {
    id: "notion",
    name: "Notion 笔记",
    description: "紧凑画布、纯平表面与低饱和标记",
  },
  {
    id: "brutalism",
    name: "Neo-Brutalism",
    description: "多色印刷、硬边框与机械反馈",
  },
];

function StyleIcon({ style }: { style: InterfaceStyle }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      {style === "liquid" ? (
        <>
          <path d="m4 8 8-4 8 4-8 4-8-4Z" />
          <path d="m4 12 8 4 8-4M4 16l8 4 8-4" />
        </>
      ) : null}
      {style === "notion" ? (
        <>
          <rect height="18" rx="2" width="15" x="4.5" y="3" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </>
      ) : null}
      {style === "brutalism" ? (
        <>
          <rect height="6" width="6" x="3" y="3" />
          <rect height="6" width="6" x="15" y="3" />
          <rect height="6" width="6" x="3" y="15" />
          <rect height="6" width="6" x="15" y="15" />
        </>
      ) : null}
    </svg>
  );
}

export function InterfaceStylePicker({
  value,
  onChange,
}: {
  value: InterfaceStyle;
  onChange: (style: InterfaceStyle) => void;
}) {
  return (
    <div className="interface-style-picker" role="group" aria-label="界面风格">
      {interfaceStyles.map((style) => (
        <button
          aria-pressed={value === style.id}
          className={`interface-style-option${value === style.id ? " active" : ""}`}
          key={style.id}
          onClick={() => onChange(style.id)}
          type="button"
        >
          <StyleIcon style={style.id} />
          <span>
            <strong>{style.name}</strong>
            <small>{style.description}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
