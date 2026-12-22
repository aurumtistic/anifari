import { NextResponse } from "next/server";
import { AnixartError, anixPostJson } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";

export async function POST(req: Request) {
  const { token } = await getAuthSession();
  if (!token) {
    return NextResponse.json({ error: "Требуется вход в аккаунт" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      releaseId?: number;
      sourceId?: number;
      position?: number;
      watched?: boolean;
    };
    const { releaseId, sourceId, position, watched = true } = body;
    if (!releaseId || !sourceId || position === undefined) {
      return NextResponse.json({ error: "Недостаточно параметров" }, { status: 400 });
    }
    const action = watched ? "watch" : "unwatch";
    await anixPostJson(
      `episode/${action}/${releaseId}/${sourceId}/${position}`,
      {},
      undefined,
      token
    );
    return NextResponse.json({ ok: true, watched });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка обновления просмотра";
    return NextResponse.json({ error: msg }, { status });
  }
}
