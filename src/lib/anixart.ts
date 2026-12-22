export const ANIXART_API_BASE_URL = (
  process.env.ANIXART_API_BASE_URL || "https://api-s.anixsekai.com"
).replace(/\/+$/, "");

export const ANIXART_USER_AGENT =
  "AnixartApp/11.1-26010100 (Android 14; SDK 34; arm64-v8a; Pixel 8; ru)";

export const ANIXART_API_VERSION = "v2";

const REQUEST_TIMEOUT_MS = 15_000;

export class AnixartError extends Error {
  status: number;
  code?: number;

  constructor(message: string, status = 502, code?: number) {
    super(message);
    this.name = "AnixartError";
    this.status = status;
    this.code = code;
  }
}

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
  token?: string | null
): string {
  const normalizedPath = path.replace(/^\/+/, "");
  const url = new URL(`${ANIXART_API_BASE_URL}/${normalizedPath}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") {
        url.searchParams.set(k, String(v));
      }
    }
  }
  if (token) {
    url.searchParams.set("token", token);
  }
  return url.toString();
}

function baseHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    "User-Agent": ANIXART_USER_AGENT,
    "API-Version": ANIXART_API_VERSION,
    Accept: "application/json",
    ...extra,
  };
}

async function fetchJson<T>(url: string, init: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await res.text();
    if (!res.ok) {
      throw new AnixartError(
        `Anixart API вернул HTTP ${res.status}`,
        res.status >= 400 && res.status < 600 ? res.status : 502
      );
    }
    if (!text) {
      throw new AnixartError("Пустой ответ от Anixart API", 502);
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new AnixartError("Некорректный JSON от Anixart API", 502);
    }
  } catch (err) {
    if (err instanceof AnixartError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AnixartError("Превышено время ожидания ответа от Anixart API", 504);
    }
    throw new AnixartError(
      err instanceof Error ? err.message : "Ошибка соединения с Anixart API",
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

export function anixGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
  token?: string | null
): Promise<T> {
  return fetchJson<T>(buildUrl(path, params, token), {
    method: "GET",
    headers: baseHeaders(),
  });
}

export function anixPostJson<T>(
  path: string,
  body: unknown,
  params?: Record<string, string | number | boolean | null | undefined>,
  token?: string | null
): Promise<T> {
  return fetchJson<T>(buildUrl(path, params, token), {
    method: "POST",
    headers: baseHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body ?? {}),
  });
}

export function anixPostForm<T>(
  path: string,
  form: Record<string, string>,
  params?: Record<string, string | number | boolean | null | undefined>,
  token?: string | null
): Promise<T> {
  const encoded = new URLSearchParams();
  for (const [k, v] of Object.entries(form)) {
    encoded.set(k, v);
  }
  return fetchJson<T>(buildUrl(path, params, token), {
    method: "POST",
    headers: baseHeaders({
      "Content-Type": "application/x-www-form-urlencoded",
    }),
    body: encoded.toString(),
  });
}
