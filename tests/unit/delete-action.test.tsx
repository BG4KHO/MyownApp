import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DeleteAction } from "../../src/shared/components/DeleteAction";
import { ToastProvider } from "../../src/shared/components/ToastProvider";

describe("DeleteAction", () => {
  it("requires confirmation before invoking deletion", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const onDeleted = vi.fn();
    render(
      <ToastProvider>
        <DeleteAction
          targetName="测试记录"
          onDelete={onDelete}
          onDeleted={onDeleted}
        />
      </ToastProvider>,
    );

    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "删除测试记录" }));
    expect(
      screen.getByRole("dialog", { name: "删除测试记录？" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "确认删除" }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("已移入回收站")).toBeInTheDocument();
  });
});
