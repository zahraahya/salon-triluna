import { z } from "zod";
import { prisma } from "./db";
import type { ActionResult } from "./zod";

export const STATUS = ["menunggu", "dikonfirmasi", "sedang_dikerjakan", "selesai", "dibatalkan"] as const;

// status sekarang -> status yang boleh dituju
const URUTAN: Record<string, string[]> = {
  menunggu: ["dikonfirmasi", "dibatalkan"],
  dikonfirmasi: ["sedang_dikerjakan", "dibatalkan"],
  sedang_dikerjakan: ["selesai"],
  selesai: [],
  dibatalkan: [],
};

export async function pindahStatus(
  id: string,
  ke: string,
  syarat: { stafId?: string; pelangganId?: string } = {}
): Promise<ActionResult<null>> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Reservasi tidak ditemukan" };

  const r = await prisma.reservasi.findUnique({
    where: { id },
    select: { status: true, staf_id: true, pelanggan_id: true },
  });
  if (!r) return { ok: false, error: "Reservasi tidak ditemukan" };
  if (syarat.stafId && r.staf_id !== syarat.stafId) return { ok: false, error: "Reservasi tidak ditemukan" };
  if (syarat.pelangganId && r.pelanggan_id !== syarat.pelangganId) return { ok: false, error: "Reservasi tidak ditemukan" };

  if (!URUTAN[r.status]?.includes(ke)) {
    return {
      ok: false,
      error: ke === "dibatalkan"
        ? "Reservasi ini tidak bisa dibatalkan"
        : `Status tidak bisa berubah dari "${r.status}" ke "${ke}"`,
    };
  }

  // updateMany + syarat status lama: aman dari klik ganda / dua orang sekaligus
  const hasil = await prisma.reservasi.updateMany({ where: { id, status: r.status }, data: { status: ke } });
  if (hasil.count === 0) return { ok: false, error: "Status baru saja berubah, muat ulang halaman" };
  return { ok: true, data: null };
}