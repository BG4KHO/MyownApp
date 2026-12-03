import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { db } from "../../src/db/database";
import { QuickCaptureForm } from "../../src/features/inbox/QuickCaptureForm";
import { ToastProvider } from "../../src/shared/components/ToastProvider";

describe("quick capture", () => {
  it("stores text in the inbox and clears the form", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <QuickCaptureForm />
      </ToastProvider>,
    );

    const input = screen.getByRole("textbox", { name: "快速备忘内容" });
    await user.type(input, "记录一个想法");
    await user.click(screen.getByRole("button", { name: "保存到收件箱" }));

    await waitFor(async () => {
      expect(await db.inbox.count()).toBeGreaterThan(0);
    });
    expect(input).toHaveValue("");
  });
});
