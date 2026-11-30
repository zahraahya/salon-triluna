
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const NAMA_COOKIE = "salon_session";

const secret = process.env.SESSION_SECRET;

if (!secret) {
  throw new Error("SESSION_SECRET belum diatur di environment.");
}

const kunci = new TextEncoder().encode(secret);

export type Session = {
  userId: string;
  jenisAkun: string;
};

export async function buatSession(
  userId: string,
  jenisAkun: string
) {
  const token = await new SignJWT({
    userId,
    jenisAkun,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(kunci);

  const store = await cookies();

  store.set(NAMA_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(NAMA_COOKIE)?.value;

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, kunci);

    if (
      typeof payload.userId !== "string" ||
      typeof payload.jenisAkun !== "string"
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      jenisAkun: payload.jenisAkun,
    };
  } catch {
    return null;
  }
}

export async function hapusSession() {
  const store = await cookies();
  store.delete(NAMA_COOKIE);
}
