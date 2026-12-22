import { NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";

interface VoteResponse {
  code: number;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { token } = await getAuthSession();
  if (!token) {
    return NextResponse.json({ error: "Требуется вход в аккаунт" }, { status: 401 });
  }
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Некорректный ID релиза" }, { status: 400 });
  }

  try {
    const body = (await req.json()) as { vote?: number };
    const vote = Number(body.vote ?? 0);
    if (vote < 0 || vote > 5) {
      return NextResponse.json({ error: "Оценка должна быть от 1 до 5" }, { status: 400 });
    }
    const path =
      vote === 0 ? `release/vote/delete/${id}` : `release/vote/add/${id}/${vote}`;
    const res = await anixGet<VoteResponse>(path, undefined, token);
    if (res.code !== 0) {
      return NextResponse.json(
        { error: `Не удалось сохранить оценку (код ${res.code})` },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, vote });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка сохранения оценки";
    return NextResponse.json({ error: msg }, { status });
  }
}
