import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ClipboardPaste from "@/components/input/ClipboardPaste";

// jsdom has no real clipboard, so build a paste event with the same shape
// the component reads: event.clipboardData.items[i].type / getAsFile()
function paste(items: { type: string; file?: File }[] | null) {
  const event = new Event("paste", { bubbles: true });
  const clipboardData =
    items === null
      ? undefined
      : { items: items.map((item) => ({ type: item.type, getAsFile: () => item.file ?? null })) };
  Object.defineProperty(event, "clipboardData", { value: clipboardData });
  act(() => {
    document.dispatchEvent(event);
  });
}

describe("ClipboardPaste", () => {
  it("hands a pasted image to the parent and announces it", () => {
    const onImageSelected = vi.fn();
    render(<ClipboardPaste onImageSelected={onImageSelected} />);
    const file = new File(["x"], "screenshot.png", { type: "image/png" });

    paste([{ type: "image/png", file }]);

    expect(onImageSelected).toHaveBeenCalledWith(file);
    expect(screen.getByRole("status")).toHaveTextContent("Image pasted from clipboard.");
  });

  it("explains what to do when the clipboard has no image", () => {
    const onImageSelected = vi.fn();
    render(<ClipboardPaste onImageSelected={onImageSelected} />);

    paste([{ type: "text/plain" }]);

    expect(onImageSelected).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/No image found on your clipboard/);
  });

  it("ignores a paste event with no clipboard data", () => {
    const onImageSelected = vi.fn();
    render(<ClipboardPaste onImageSelected={onImageSelected} />);

    paste(null);

    expect(onImageSelected).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("stops listening once the tab is closed", () => {
    // the listener lives on document, so a leak would keep firing after unmount
    const onImageSelected = vi.fn();
    const { unmount } = render(<ClipboardPaste onImageSelected={onImageSelected} />);
    unmount();

    paste([{ type: "image/png", file: new File(["x"], "a.png", { type: "image/png" }) }]);

    expect(onImageSelected).not.toHaveBeenCalled();
  });
});
