"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { butuhRole, dataTidakValid } from "@/lib/guard";

// Sesuai database: pembayaran.metode hanya "tunai" atau "transfer"
const METODE = ["tunai", "transfer"] as const;

const schema = z.object({
  reservasi_id: z.string().uuid(),
  metode: z.enum(METODE),
});

/**
 * Pelanggan memilih cara bayar. Pembayaran dicatat berstatus "belum_bayar".
 * Admin yang mengubahnya jadi "lunas" lewat catatPembayaran.
 */
export async function pilihMetodePembayaran(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  const p = schema.safeParse(input);
  if (!p.success) return dataTidakValid(p.error);
  const { reservasi_id, metode } = p.data;

  const r = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: { pelanggan_id: true, total_biaya: true, status: true },
  });
  if (!r || r.pelanggan_id !== a.session.userId) {
    return { ok: false as const, error: "Reservasi tidak ditemukan" };
  }
  if (r.status === "dibatalkan" || r.status === "selesai") {
    return { ok: false as const, error: "Reservasi ini sudah tidak aktif" };
  }

  const lunas = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "lunas" },
    select: { id: true },
  });
  if (lunas) return { ok: false as const, error: "Reservasi ini sudah dibayar" };

  const menunggu = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "belum_bayar" },
    select: { id: true },
  });

  if (menunggu) {
    await prisma.pembayaran.update({ where: { id: menunggu.id }, data: { metode } });
  } else {
    await prisma.pembayaran.create({
      data: { reservasi_id, jumlah: r.total_biaya, metode, status: "belum_bayar" },
    });
  }

  return { ok: true as const, data: null };
}