import { NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";

export async function POST(req: Request) {
  const { token } = await getAuthSession();
  if (!token) {
    return NextResponse.json({ ok: false, skipped: true });
  }
  try {
    const body = (await req.json()) as {
      releaseId?: number;
      sourceId?: number;
      position?: number;
    };
    const { releaseId, sourceId, position } = body;
    if (!releaseId || !sourceId || position === undefined) {
      return NextResponse.json({ error: "Недостаточно параметров" }, { status: 400 });
    }
    await anixGet(`history/add/${releaseId}/${sourceId}/${position}`, undefined, token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка записи истории";
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(req: Request) {
  const { token } = await getAuthSession();
  if (!token) {
    return NextResponse.json({ error: "Требуется вход в аккаунт" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const releaseId = searchParams.get("releaseId");
    if (!releaseId || !/^\d+$/.test(releaseId)) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }
    await anixGet(`history/delete/${releaseId}`, undefined, token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка удаления из истории";
    return NextResponse.json({ error: msg }, { status });
  }
}
