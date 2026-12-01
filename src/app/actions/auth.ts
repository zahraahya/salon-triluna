
"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  loginSchema,
  registrasiSchema,
  type ActionResult,
} from "@/lib/zod";
import {
  buatSession,
  getSession,
  hapusSession,
} from "@/lib/session";

export async function registrasi(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const parsed = registrasiSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "Data tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const { nama, email, password, jenis_kelamin, no_hp } = parsed.data;

    const sudahAda = await prisma.pengguna.findUnique({
      where: { email },
      select: { id: true },
    });

    if (sudahAda) {
      return {
        ok: false,
        error: "Email sudah terdaftar",
      };
    }

    const password_hash = await bcrypt.hash(password, 10);

    const user = await prisma.pengguna.create({
      data: {
        nama,
        email,
        password_hash,
        jenis_kelamin,
        no_hp: no_hp || null,
        // jenis_akun otomatis menggunakan default pelanggan
      },
      select: {
        id: true,
        jenis_akun: true,
      },
    });

    await buatSession(user.id, user.jenis_akun);

    return {
      ok: true,
      data: { id: user.id },
    };
  } catch (error) {
    console.error("Gagal registrasi:", error);

    return {
      ok: false,
      error: "Registrasi gagal. Silakan coba kembali.",
    };
  }
}

export async function login(
  input: unknown
): Promise<ActionResult<{ jenisAkun: string }>> {
  const parsed = loginSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "Data tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const { email, password } = parsed.data;

    const user = await prisma.pengguna.findUnique({
      where: { email },
    });

    if (!user) {
      return {
        ok: false,
        error: "Email atau password salah",
      };
    }

    const cocok = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!cocok) {
      return {
        ok: false,
        error: "Email atau password salah",
      };
    }

    await buatSession(user.id, user.jenis_akun);

    return {
      ok: true,
      data: { jenisAkun: user.jenis_akun },
    };
  } catch (error) {
    console.error("Gagal login:", error);

    return {
      ok: false,
      error: "Login gagal. Silakan coba kembali.",
    };
  }
}

export async function logout(): Promise<ActionResult<null>> {
  try {
    await hapusSession();

    return {
      ok: true,
      data: null,
    };
  } catch (error) {
    console.error("Gagal logout:", error);

    return {
      ok: false,
      error: "Logout gagal. Silakan coba kembali.",
    };
  }
}

export async function penggunaSaatIni() {
  const session = await getSession();

  if (!session) return null;

  return prisma.pengguna.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      nama: true,
      email: true,
      no_hp: true,
      jenis_akun: true,
    },
  });
}
