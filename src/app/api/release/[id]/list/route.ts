import { NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";

interface ListResponse {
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
    const body = (await req.json()) as { status?: number; prevStatus?: number };
    const status = Number(body.status ?? 0);
    const prevStatus = Number(body.prevStatus ?? 0);

    if (status < 0 || status > 5) {
      return NextResponse.json({ error: "Некорректный статус" }, { status: 400 });
    }

    if (status === 0) {
      if (prevStatus >= 1 && prevStatus <= 5) {
        await anixGet<ListResponse>(
          `profile/list/delete/${prevStatus}/${id}`,
          undefined,
          token
        );
      }
      return NextResponse.json({ ok: true, status: 0 });
    }

    const res = await anixGet<ListResponse>(
      `profile/list/add/${status}/${id}`,
      undefined,
      token
    );
    if (res.code !== 0) {
      return NextResponse.json(
        { error: `Не удалось обновить статус (код ${res.code})` },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, status });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка обновления списка";
    return NextResponse.json({ error: msg }, { status });
  }
}
