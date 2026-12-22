import { NextRequest, NextResponse } from "next/server";
import { AnixartError, anixGet, anixPostJson } from "@/lib/anixart";
import { getAuthSession } from "@/lib/auth-cookie";
import type { ReleaseComment } from "@/lib/types";

interface CommentsPageableResponse {
  code: number;
  content?: ReleaseComment[];
  total_count?: number;
  total_page_count?: number;
  current_page?: number;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Некорректный ID релиза" }, { status: 400 });
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(0, Number(sp.get("page") || "0") || 0);
  const sort = Number(sp.get("sort") || "3") || 3;
  const commentId = sp.get("commentId");

  try {
    const { token } = await getAuthSession();
    let res: CommentsPageableResponse;

    if (commentId && /^\d+$/.test(commentId)) {
      res = await anixPostJson<CommentsPageableResponse>(
        `release/comment/replies/${commentId}/${page}`,
        {},
        { sort: 1 },
        token
      );
    } else {
      res = await anixGet<CommentsPageableResponse>(
        `release/comment/all/${id}/${page}`,
        { sort },
        token
      );
    }

    const items = res.content || [];
    return NextResponse.json({
      items,
      page,
      totalCount: res.total_count ?? items.length,
      totalPages: res.total_page_count ?? 1,
      hasMore:
        typeof res.total_page_count === "number"
          ? page + 1 < res.total_page_count
          : items.length >= 20,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка загрузки комментариев";
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function POST(req: Request) {
  const { token } = await getAuthSession();
  if (!token) {
    return NextResponse.json({ error: "Требуется вход в аккаунт" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { commentId?: number; vote?: number };
    const commentId = Number(body.commentId || 0);
    const vote = Number(body.vote ?? 0);
    if (!commentId || ![0, 1, 2].includes(vote)) {
      return NextResponse.json({ error: "Некорректные параметры" }, { status: 400 });
    }

    await anixGet(`release/comment/vote/${commentId}/${vote}`, undefined, token);
    return NextResponse.json({ ok: true, commentId, vote });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка голосования";
    return NextResponse.json({ error: msg }, { status });
  }
}
