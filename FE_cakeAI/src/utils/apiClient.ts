import { getStaffAuthToken } from "@/stores/staffAuthStore";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000/api/v1";

function resolveAuthToken(): string {
  if (typeof window === "undefined") return "";
  const staffToken = getStaffAuthToken();
  if (staffToken) return staffToken;
  try {
    const clientToken =
      localStorage.getItem("cakeai_token") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token") ||
      "";
    if (
      clientToken &&
      !clientToken.startsWith("mock-") &&
      !clientToken.startsWith("dev-") &&
      clientToken.split(".").length === 3
    ) {
      return clientToken;
    }
  } catch {}
  return "";
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = path.startsWith("http") ? path : `${BASE_URL}${normalizedPath}`;
  const token = resolveAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const errMsg = json?.detail || json?.message || `HTTP Error ${response.status}`;
    throw new Error(errMsg);
  }
  return json as T;
}

const apiClient = {
  get: <T = any>(path: string) => request<T>(path, { method: "GET" }),
  post: <T = any>(path: string, body?: any) =>
    request<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T = any>(path: string, body?: any) =>
    request<T>(path, {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T = any>(path: string, body?: any) =>
    request<T>(path, {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T = any>(path: string) => request<T>(path, { method: "DELETE" }),
};

export default apiClient;
