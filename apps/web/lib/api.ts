export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type Role = "SUPER_ADMIN" | "CAFE_ADMIN" | "CASHIER";

export type AuthUser = {
  id: string;
  username: string;
  role: Role;
  cafeId: string | null;
};

const TOKEN_KEY = "cafe_flow_token";
const USER_KEY = "cafe_flow_user";

export function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) ?? "";
}

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

export function setSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function errorMessage(data: { message?: unknown } | null): string {
  const message = data?.message;
  if (Array.isArray(message)) return message.map(String).join("\n");
  if (typeof message === "string" && message.trim()) return message;
  return "Request failed";
}

export async function api<T>(path: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (auth) headers.set("Authorization", `Bearer ${getToken()}`);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Failed to fetch");
  }
  const text = await response.text();
  let data: { message?: unknown } | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as { message?: unknown };
    } catch {
      throw new Error("Request failed");
    }
  }
  if (!response.ok) throw new Error(errorMessage(data));
  return data as T;
}
