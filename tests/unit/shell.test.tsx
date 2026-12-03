import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../src/app/routes";
import { ToastProvider } from "../../src/shared/components/ToastProvider";

function renderRoute(path = "/") {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("application shell", () => {
  it("renders all nine navigation destinations", () => {
    renderRoute();
    const navigation = screen.getByRole("navigation", { name: "主导航" });
    expect(navigation.querySelectorAll("a")).toHaveLength(10);
    expect(screen.getByRole("link", { name: /数据与设置/ })).toHaveAttribute(
      "href",
      "/data",
    );
  });

  it("renders the requested major page", () => {
    const { unmount } = renderRoute("/development");
    expect(
      screen.getByRole("heading", { level: 1, name: "开发工作" }),
    ).toBeInTheDocument();
    unmount();

    renderRoute("/fitness");
    expect(
      screen.getByRole("heading", { level: 1, name: "健身计划" }),
    ).toBeInTheDocument();
  });

  it("opens and closes the global quick capture dialog", () => {
    renderRoute();
    fireEvent.click(screen.getByRole("button", { name: "快速备忘" }));
    expect(screen.getByRole("dialog", { name: "快速备忘" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(
      screen.queryByRole("dialog", { name: "快速备忘" }),
    ).not.toBeInTheDocument();
  });
});
