import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import FileUpload from "@/components/input/FileUpload";

// a File we can build in jsdom without a real 10MB buffer
function fakeFile(type: string, sizeBytes = 1_000): File {
  const file = new File(["x"], "photo", { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

// the real <input type="file"> is hidden behind the button, so reach it directly
function chooseFile(container: HTMLElement, file: File) {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

describe("FileUpload", () => {
  it("shows an accessible button instead of the raw file input", () => {
    render(<FileUpload onImageSelected={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Click to choose an image" })).toBeInTheDocument();
  });

  it("hands a valid image to the parent", () => {
    const onImageSelected = vi.fn();
    const { container } = render(<FileUpload onImageSelected={onImageSelected} />);
    const file = fakeFile("image/png");

    chooseFile(container, file);

    expect(onImageSelected).toHaveBeenCalledWith(file);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rejects an unsupported type and never calls the parent", () => {
    const onImageSelected = vi.fn();
    const { container } = render(<FileUpload onImageSelected={onImageSelected} />);

    chooseFile(container, fakeFile("application/pdf"));

    expect(onImageSelected).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/JPEG/);
  });

  it("rejects a file over 10MB", () => {
    const onImageSelected = vi.fn();
    const { container } = render(<FileUpload onImageSelected={onImageSelected} />);

    chooseFile(container, fakeFile("image/jpeg", 11 * 1024 * 1024));

    expect(onImageSelected).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/10MB/);
  });

  it("clears the error once a valid file is chosen", () => {
    const { container } = render(<FileUpload onImageSelected={vi.fn()} />);

    chooseFile(container, fakeFile("application/pdf"));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    chooseFile(container, fakeFile("image/png"));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
