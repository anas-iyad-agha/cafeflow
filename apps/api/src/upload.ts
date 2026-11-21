import { BadRequestException } from "@nestjs/common";

export type Upload = { buffer: Buffer; mimetype: string; size: number };

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function readUpload(file: Upload | undefined, label: "Logo" | "Image", required: boolean) {
  if (!file || file.size === 0) {
    if (required) throw new BadRequestException(`${label} is required`);
    return null;
  }
  if (file.size > MAX_IMAGE_BYTES) throw new BadRequestException(`${label} must be 2 MB or smaller`);
  const type = detectImageType(file);
  if (!type) throw new BadRequestException(`${label} must be an image`);
  return { bytes: file.buffer, type };
}

function detectImageType(file: Upload): string | null {
  const buffer = file.buffer;
  const mime = file.mimetype === "image/jpg" ? "image/jpeg" : file.mimetype;
  if (mime === "image/jpeg" && buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return mime;
  if (mime === "image/png" && buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return mime;
  if (mime === "image/gif" && buffer.length > 6) {
    const head = buffer.subarray(0, 6).toString("ascii");
    if (head === "GIF87a" || head === "GIF89a") return mime;
  }
  if (mime === "image/webp" && buffer.length > 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return mime;
  return null;
}
