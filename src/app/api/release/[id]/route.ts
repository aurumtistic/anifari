import { NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import type { Release } from "@/lib/types";

interface ReleaseResponse {
  code: number;
  release?: Release;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Некорректный ID релиза" }, { status: 400 });
  }

  try {
    const { token } = await getAuthSession();
    const res = await anixGet<ReleaseResponse>(
      `release/${id}`,
      { extended_mode: true },
      token
    );
    if (res.code !== 0 || !res.release) {
      return NextResponse.json({ error: "Релиз не найден" }, { status: 404 });
    }
    return NextResponse.json({ release: res.release });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка загрузки релиза";
    return NextResponse.json({ error: msg }, { status });
  }
}
