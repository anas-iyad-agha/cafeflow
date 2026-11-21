import { BadRequestException } from "@nestjs/common";

export function requiredText(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestException(`${label} is required`);
  }
  return value.trim();
}

export function optionalText(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new BadRequestException("Expected text");
  return value.trim();
}

export function parsePercent(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 100) {
    throw new BadRequestException("Discount percent must be a whole number from 0 to 100");
  }
  return n;
}

export function parseColor(value: unknown, label: string): string {
  if (typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    throw new BadRequestException(`${label} must be a color like #112233`);
  }
  return value;
}

export function parseTableCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new BadRequestException("Table count must be a whole number starting at 1");
  }
  return n;
}

export function parseCoordinates(latitude: unknown, longitude: unknown): { latitude: number | null; longitude: number | null } {
  const lat = parseCoordinate(latitude, -90, 90);
  const lng = parseCoordinate(longitude, -180, 180);
  if ((lat === null) !== (lng === null)) throw new BadRequestException("Choose a place on the map");
  return { latitude: lat, longitude: lng };
}

function parseCoordinate(value: unknown, min: number, max: number): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < min || n > max) throw new BadRequestException("Choose a place on the map");
  return Math.round(n * 1e6) / 1e6;
}

const SOCIAL_SITES = ["Instagram", "Facebook", "X", "TikTok", "YouTube", "Snapchat", "WhatsApp"] as const;

export function parseSocialLinks(value: unknown): { label: string; url: string }[] {
  if (value === undefined || value === null || value === "") return [];
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      throw new BadRequestException("Social links must be a list");
    }
  }
  if (!Array.isArray(value)) throw new BadRequestException("Social links must be a list");
  return value.map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      throw new BadRequestException(`Social link ${index + 1} is invalid`);
    }
    const row = entry as { label?: unknown; url?: unknown };
    const label = requiredText(row.label, `Social link ${index + 1} label`);
    if (!(SOCIAL_SITES as readonly string[]).includes(label)) {
      throw new BadRequestException("Choose a social site");
    }
    return {
      label,
      url: requiredText(row.url, `Social link ${index + 1} url`),
    };
  });
}

export function money(value: { toString(): string } | number): number {
  return Math.round(Number(value) * 100) / 100;
}
