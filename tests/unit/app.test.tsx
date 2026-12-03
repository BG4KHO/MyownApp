import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../../src/app/App";

describe("App bootstrap", () => {
  it("renders the application shell on startup", () => {
    render(<App />);
    expect(
      screen.getByRole("navigation", { name: "主导航" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "首页总览" })).toBeInTheDocument();
  });
});
