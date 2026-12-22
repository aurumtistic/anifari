import { NextResponse } from "next/server";
import { AnixartError, anixPostForm } from "@/lib/anixart";
import { setAuthSession } from "@/lib/auth-cookie";
import type { Profile, ProfileToken } from "@/lib/types";

interface SignInResponse {
  code: number;
  profile?: Profile;
  profileToken?: ProfileToken;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { login?: string; password?: string };
    const login = (body.login || "").trim();
    const password = body.password || "";
    if (!login || !password) {
      return NextResponse.json(
        { ok: false, error: "Введите логин и пароль" },
        { status: 400 }
      );
    }

    const res = await anixPostForm<SignInResponse>("auth/signIn", {
      login,
      password,
    });

    if (res.code === 2) {
      return NextResponse.json(
        { ok: false, error: "Неверный логин или email" },
        { status: 401 }
      );
    }
    if (res.code === 3) {
      return NextResponse.json(
        { ok: false, error: "Неверный пароль" },
        { status: 401 }
      );
    }
    if (res.code !== 0 || !res.profileToken?.token || !res.profile?.id) {
      return NextResponse.json(
        { ok: false, error: `Не удалось войти (код ${res.code})` },
        { status: 401 }
      );
    }

    await setAuthSession(res.profileToken.token, res.profile.id);
    return NextResponse.json({ ok: true, profile: res.profile });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка авторизации";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
