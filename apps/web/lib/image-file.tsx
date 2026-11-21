"use client";

import { useEffect, useId, useState } from "react";
import { useI18n } from "./i18n";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];

export function chosenFile(value: FormDataEntryValue | File | null | undefined): File | null {
  return value instanceof File && value.size > 0 ? value : null;
}

export async function fitImageFile(file: File): Promise<File> {
  if (file.size <= MAX_IMAGE_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  let width = bitmap.width;
  let height = bitmap.height;
  let quality = 0.92;
  let best: Blob | null = null;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const context = canvas.getContext("2d");
    if (!context) break;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) break;
    best = blob;
    if (blob.size <= MAX_IMAGE_BYTES) {
      bitmap.close();
      const base = file.name.replace(/\.[^.]+$/, "") || "image";
      return new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
    }
    if (quality > 0.45) quality -= 0.08;
    else {
      width *= 0.82;
      height *= 0.82;
      quality = 0.82;
    }
  }

  bitmap.close();
  if (best && best.size <= MAX_IMAGE_BYTES) {
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([best], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  }
  throw new Error("Image must be 2 MB or smaller");
}

export function imageProblem(file: File | null, label: "Logo" | "Image", required: boolean): string {
  if (!file) return required ? `${label} is required` : "";
  if (!IMAGE_TYPES.includes(file.type) && file.type !== "image/jpeg") return `${label} must be an image`;
  if (file.size > MAX_IMAGE_BYTES) return `${label} must be 2 MB or smaller`;
  return "";
}

export function FilePicker({ name, file, onChange }: { name?: string; file: File | null; onChange: (file: File | null) => void }) {
  const { t } = useI18n();
  const id = useId();
  const [busy, setBusy] = useState(false);

  return (
    <div className="file-picker">
      <input
        id={id}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={busy}
        onChange={(event) => {
          const input = event.currentTarget;
          const selected = chosenFile(input.files?.[0]);
          void (async () => {
            if (!selected) {
              onChange(null);
              return;
            }
            setBusy(true);
            try {
              const fitted = await fitImageFile(selected);
              onChange(fitted);
              if (name) {
                const transfer = new DataTransfer();
                transfer.items.add(fitted);
                input.files = transfer.files;
              } else {
                input.value = "";
              }
            } catch {
              onChange(null);
              input.value = "";
            } finally {
              setBusy(false);
            }
          })();
        }}
      />
      <label className={busy ? "btn-secondary" : "btn-secondary"} htmlFor={id} aria-disabled={busy}>
        {busy ? t("compressingImage") : file ? t("changeFile") : t("chooseFile")}
      </label>
      <span className="muted file-picker-name" dir={file ? "ltr" : undefined} title={file?.name}>
        {file ? file.name : t("noFileChosen")}
      </span>
    </div>
  );
}

export function ImagePreview({ file, src, className = "upload-preview" }: { file?: File | null; src?: string; className?: string }) {
  const [local, setLocal] = useState("");
  useEffect(() => {
    if (!file) {
      setLocal("");
      return;
    }
    const url = URL.createObjectURL(file);
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const shown = local || src || "";
  if (!shown) return null;
  return <img className={className} src={shown} alt="" />;
}
