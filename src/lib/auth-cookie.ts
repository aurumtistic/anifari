import { cookies } from "next/headers";

export const TOKEN_COOKIE = "anifari_token";
export const UID_COOKIE = "anifari_uid";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

function isSecureCookie(): boolean {
  return process.env.COOKIE_SECURE === "true";
}

export async function getAuthSession(): Promise<{
  token: string | null;
  uid: number | null;
}> {
  const store = await cookies();
  const token = store.get(TOKEN_COOKIE)?.value?.trim() || null;
  const uidRaw = store.get(UID_COOKIE)?.value?.trim();
  const uid = uidRaw && /^\d+$/.test(uidRaw) ? Number(uidRaw) : null;
  return { token, uid };
}

export async function setAuthSession(token: string, uid: number): Promise<void> {
  const store = await cookies();
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: THIRTY_DAYS,
    secure: isSecureCookie(),
  };
  store.set(TOKEN_COOKIE, token, opts);
  store.set(UID_COOKIE, String(uid), opts);
}

export async function clearAuthSession(): Promise<void> {
  const store = await cookies();
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
    secure: isSecureCookie(),
  };
  store.set(TOKEN_COOKIE, "", opts);
  store.set(UID_COOKIE, "", opts);
}
