import { describe, expect, it } from "vitest";

import { CameraImageInput } from "@/lib/cameraImageInput";
import { ClipboardImageInput } from "@/lib/clipboardImageInput";
import { FileImageInput } from "@/lib/fileImageInput";
import type { ImageInput } from "@/lib/imageInput";

// The point of this file: code that only knows about ImageInput gets different
// behaviour from each subclass without ever checking which one it has.
// That is polymorphism. Every variable below has the parent type.
const inputs: ImageInput[] = [new FileImageInput(), new CameraImageInput(), new ClipboardImageInput()];

function validPng(): File {
  return new File(["x"], "a.png", { type: "image/png" });
}

describe("ImageInput subclasses used through the parent type", () => {
  it("the same accept(null) call gives each subclass's own message", () => {
    const messages = inputs.map((input) => {
      const result = input.accept(null);
      return result.ok ? "" : result.message;
    });

    // three different, non-empty messages
    expect(messages.every((message) => message.length > 0)).toBe(true);
    expect(new Set(messages).size).toBe(3);
  });

  it("the same valid image is accepted by all three, announced three different ways", () => {
    const announcements = inputs.map((input) => {
      const result = input.accept(validPng());
      return result.ok ? result.announcement : "";
    });

    expect(announcements.every((text) => text.length > 0)).toBe(true);
    expect(new Set(announcements).size).toBe(3);
  });
});
