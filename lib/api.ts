import { API_URL } from "./config";

const KEY = "coop.tokens";
type Tokens = { accessToken: string; refreshToken: string };

export function getTokens(): Tokens | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}
export function setTokens(t: Tokens | null) {
  if (t) localStorage.setItem(KEY, JSON.stringify({ accessToken: t.accessToken, refreshToken: t.refreshToken }));
  else localStorage.removeItem(KEY);
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
};

// A API rotaciona o refresh token: reutilizar um antigo derruba todas as sessões.
// Por isso só uma renovação roda por vez (nesta aba e entre abas).
let refreshing: Promise<boolean> | null = null;

async function doRefresh(staleAccess: string): Promise<boolean> {
  const current = getTokens();
  if (!current) return false;
  if (current.accessToken !== staleAccess) return true; // outra aba já renovou
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: current.refreshToken }),
  });
  if (res.ok) {
    setTokens(await res.json());
    return true;
  }
  if (res.status === 401) setTokens(null);
  return false;
}

function refresh(staleAccess: string) {
  refreshing ??= (async () =>
    navigator.locks ? navigator.locks.request("coop.refresh", () => doRefresh(staleAccess)) : doRefresh(staleAccess))().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function send(path: string, opts: Options, access?: string) {
  const url = new URL(API_URL + path);
  for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const form = opts.body instanceof FormData;
  const headers: Record<string, string> = {};
  if (access) headers.Authorization = `Bearer ${access}`;
  if (opts.body !== undefined && !form) headers["Content-Type"] = "application/json";
  try {
    return await fetch(url, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : form ? (opts.body as FormData) : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError(0, "Não foi possível falar com o servidor. Verifique a conexão e tente de novo.");
  }
}

async function request(path: string, opts: Options): Promise<Response> {
  const access = getTokens()?.accessToken;
  let res = await send(path, opts, access);
  const publicRoute = /^\/auth\/(login|register|refresh|logout|forgot-password|reset-password)$/.test(path);
  if (res.status === 401 && !publicRoute) {
    if (access && (await refresh(access))) res = await send(path, opts, getTokens()?.accessToken);
    if (res.status === 401) {
      setTokens(null);
      location.assign("/login");
    }
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const msg = Array.isArray(data?.message) ? data.message.join("; ") : data?.message;
    throw new ApiError(res.status, res.status === 429 ? "Muitas requisições. Aguarde um minuto." : (msg ?? `Erro ${res.status}`));
  }
  return res;
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const text = await (await request(path, opts)).text(); // algumas rotas respondem vazio (ex.: /focus/active)
  return (text ? JSON.parse(text) : null) as T;
}

export async function apiBlob(path: string): Promise<Blob> {
  return (await request(path, {})).blob();
}
