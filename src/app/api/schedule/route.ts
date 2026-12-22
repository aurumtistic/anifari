import { NextResponse } from "next/server";
import { AnixartError, anixGet } from "@/lib/anixart";
import type { ScheduleResponse } from "@/lib/types";

export async function GET() {
  try {
    const res = await anixGet<ScheduleResponse>("schedule");
    return NextResponse.json({
      monday: res.monday || [],
      tuesday: res.tuesday || [],
      wednesday: res.wednesday || [],
      thursday: res.thursday || [],
      friday: res.friday || [],
      saturday: res.saturday || [],
      sunday: res.sunday || [],
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка загрузки расписания";
    return NextResponse.json({ error: msg }, { status });
  }
}
