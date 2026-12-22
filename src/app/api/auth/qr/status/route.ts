import { NextResponse } from "next/server";
import { AnixartError, anixPostForm } from "@/lib/anixart";
import { setAuthSession } from "@/lib/auth-cookie";
import type { Profile, ProfileToken } from "@/lib/types";

interface QrStatusResponse {
  code: number;
  status?: number;
  device?: string;
  country_code?: string;
  attempts_left?: number;
  profile?: Profile;
  profileToken?: ProfileToken;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { key?: string; secret?: string };
    const key = (body.key || "").trim();
    const secret = (body.secret || "").trim();
    if (!key || !secret) {
      return NextResponse.json(
        { ok: false, error: "Отсутствуют параметры QR-сессии" },
        { status: 400 }
      );
    }

    const res = await anixPostForm<QrStatusResponse>("auth/qr/status", {
      key,
      secret,
    });

    if (res.code === 2) {
      return NextResponse.json({ ok: true, expired: true, confirmed: false });
    }
    if (res.code === 3) {
      return NextResponse.json({ ok: true, declined: true, confirmed: false });
    }
    if (res.code === 4 || res.code === 6) {
      return NextResponse.json(
        { ok: false, error: "Слишком много попыток. Обновите QR-код." },
        { status: 429 }
      );
    }
    if (res.code !== 0) {
      return NextResponse.json(
        { ok: false, error: `Ошибка проверки QR (код ${res.code})` },
        { status: 502 }
      );
    }

    if (res.status === 2 && res.profileToken?.token && res.profile?.id) {
      await setAuthSession(res.profileToken.token, res.profile.id);
      return NextResponse.json({
        ok: true,
        confirmed: true,
        status: 2,
        profile: res.profile,
      });
    }

    return NextResponse.json({
      ok: true,
      confirmed: false,
      status: res.status ?? 0,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка проверки QR";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
