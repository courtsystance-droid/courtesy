import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const COOKIE_NAME = "courtsy_member_token";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 hari

function getSigningKey(passcode: string): Buffer {
  const sessionSecret = process.env.SESSION_SECRET || passcode;
  return crypto.createHmac("sha256", sessionSecret).update(passcode).digest();
}

function safeCompare(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function createSessionToken(passcode: string): string {
  const expiresAt = Date.now() + SESSION_MAX_AGE_SEC * 1000;
  const payload = String(expiresAt);
  const signature = crypto
    .createHmac("sha256", getSigningKey(passcode))
    .update(payload)
    .digest("hex");
  return `${payload}.${signature}`;
}

function verifySessionToken(
  token: string | undefined,
  passcode: string
): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [expiresAtStr, signature] = parts;
  if (!/^\d+$/.test(expiresAtStr) || !signature) return false;

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;

  const expectedSignature = crypto
    .createHmac("sha256", getSigningKey(passcode))
    .update(expiresAtStr)
    .digest("hex");

  return safeCompare(signature, expectedSignature);
}

// Cek apakah sesi cookie masih aktif
export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME);
  const serverPasscode = process.env.CLUB_PASSCODE;

  const isValid = serverPasscode
    ? verifySessionToken(session?.value, serverPasscode)
    : false;

  return NextResponse.json({ authenticated: isValid });
}

// Verifikasi sandi di server
export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body.passcode !== "string") {
      return NextResponse.json(
        { error: "Format sandi tidak valid." },
        { status: 400 }
      );
    }

    const inputPasscode = body.passcode.trim();
    if (!inputPasscode) {
      return NextResponse.json(
        { error: "Sandi wajib diisi." },
        { status: 400 }
      );
    }

    const serverPasscode = process.env.CLUB_PASSCODE;
    if (!serverPasscode) {
      return NextResponse.json(
        { error: "CLUB_PASSCODE belum diatur di server." },
        { status: 500 }
      );
    }

    // Jeda kecil untuk memperlambat tebakan manual.
    // Untuk proteksi brute-force sungguhan, pasang rate limiter di WAF/hosting/Redis.
    await new Promise((resolve) => setTimeout(resolve, 700));

    if (!safeCompare(inputPasscode, serverPasscode)) {
      return NextResponse.json({ error: "Sandi salah." }, { status: 401 });
    }

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, createSessionToken(serverPasscode), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SEC,
    });

    return NextResponse.json({
      authenticated: true,
      // CATATAN PENTING: mengirim password Firebase ke browser berisiko bocor.
      // Dipertahankan sementara agar TokenModal saat ini tetap jalan;
      // sebaiknya segera ganti ke Firebase Admin SDK (createCustomToken) dan hapus 2 baris ini.
      fbEmail: process.env.CLUB_FB_EMAIL || "",
      fbPassword: process.env.CLUB_FB_PASSWORD || "",
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }
}

// Hapus sesi saat member klik Kunci Kembali
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return NextResponse.json({ authenticated: false });
}