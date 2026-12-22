import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { AnixartError, anixPostForm } from "@/lib/anixart";

interface QrCreateResponse {
  code: number;
  key?: string;
  secret?: string;
  pin?: string;
  expires_in?: number;
  poll_interval?: number;
}

export async function POST() {
  try {
    const res = await anixPostForm<QrCreateResponse>("auth/qr/create", {
      device: "Anifari Safari",
    });
    if (res.code !== 0 || !res.key || !res.secret) {
      return NextResponse.json(
        { ok: false, error: `Не удалось создать QR-код (код ${res.code})` },
        { status: 502 }
      );
    }

    const qrPayload = `https://anixart-app.com/qr/${res.key}`;
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 2,
      width: 240,
      color: { dark: "#0D0E11", light: "#FFFFFF" },
    });

    return NextResponse.json({
      ok: true,
      key: res.key,
      secret: res.secret,
      pin: res.pin || "",
      expiresIn: res.expires_in ?? 120,
      pollInterval: res.poll_interval ?? 3,
      qrDataUrl,
      qrPayload,
    });
  } catch (err) {
    const status = err instanceof AnixartError ? err.status : 500;
    const msg = err instanceof Error ? err.message : "Ошибка создания QR-кода";
    return NextResponse.json({ ok: false, error: msg }, { status });
  }
}
