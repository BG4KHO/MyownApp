import type { NavigationItem } from "./navigation";

export function NavigationIcon({ icon }: { icon: NavigationItem["icon"] }) {
  return (
    <svg
      aria-hidden="true"
      className="nav-icon"
      fill="none"
      viewBox="0 0 20 20"
    >
      {icon === "home" ? (
        <>
          <path d="M3.2 9.8 10 3.7l6.8 6.1" />
          <path d="M5.2 8.6v7.5h9.6V8.6M8.1 16.1v-4.7h3.8v4.7" />
        </>
      ) : null}
      {icon === "calendar" ? (
        <>
          <rect height="13.2" rx="2.4" width="14.6" x="2.7" y="4.3" />
          <path d="M2.7 8h14.6M6.4 2.8v3M13.6 2.8v3" />
          <path d="M6.2 11.3h2M11.8 11.3h2M6.2 14.4h2" />
        </>
      ) : null}
      {icon === "content" ? (
        <>
          <path d="m4.1 14.8.7-3.4L13.6 2.6l3.8 3.8-8.8 8.8-3.4.6Z" />
          <path d="m12 4.2 3.8 3.8M4.8 11.4l3.8 3.8" />
        </>
      ) : null}
      {icon === "code" ? (
        <>
          <path d="m7 5.2-4.4 4.7L7 14.8M13 5.2l4.4 4.7L13 14.8" />
          <path d="m11.4 3.8-2.8 12.4" />
        </>
      ) : null}
      {icon === "briefcase" ? (
        <>
          <rect height="10.8" rx="2.2" width="15" x="2.5" y="6.1" />
          <path d="M7 6.1V4.3c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6v1.8M2.5 10.1h15M8.4 10.1v1.7h3.2v-1.7" />
        </>
      ) : null}
      {icon === "fitness" ? (
        <>
          <path d="M5.2 7.1v5.8M2.9 8.2v3.6M14.8 7.1v5.8M17.1 8.2v3.6M5.2 10h9.6" />
        </>
      ) : null}
      {icon === "diet" ? (
        <>
          <path d="M10 6.1c-2.7-1.7-6.1.1-6.1 3.8 0 3.5 2.8 6.8 4.6 6.1.9-.3 2.1-.3 3 0 1.8.7 4.6-2.6 4.6-6.1 0-3.7-3.4-5.5-6.1-3.8Z" />
          <path d="M10.5 5.8c.1-1.5.9-2.6 2.5-3.1" />
        </>
      ) : null}
      {icon === "game" ? (
        <>
          <path d="M5.2 6.3h9.6c2 0 3.5 2 3 4l-.8 3.3c-.4 1.5-2.2 2-3.3.9L12 12.9H8l-1.7 1.6c-1.1 1.1-2.9.6-3.3-.9l-.8-3.3c-.5-2 1-4 3-4Z" />
          <path d="M6.5 9v2.8M5.1 10.4h2.8M13.4 9.7h.1M15.3 11.1h.1" />
        </>
      ) : null}
      {icon === "book" ? (
        <>
          <path d="M3.2 4.1c2.4-.5 4.7 0 6.8 1.3v11c-2.1-1.3-4.4-1.8-6.8-1.3v-11Z" />
          <path d="M16.8 4.1c-2.4-.5-4.7 0-6.8 1.3v11c2.1-1.3 4.4-1.8 6.8-1.3v-11Z" />
        </>
      ) : null}
      {icon === "settings" ? (
        <>
          <circle cx="10" cy="10" r="2.8" />
          <path d="M10 2.7v1.7M10 15.6v1.7M17.3 10h-1.7M4.4 10H2.7M15.2 4.8l-1.2 1.2M6 14l-1.2 1.2M15.2 15.2 14 14M6 6 4.8 4.8" />
        </>
      ) : null}
    </svg>
  );
}
