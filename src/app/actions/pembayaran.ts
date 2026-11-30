
"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { butuhRole, dataTidakValid } from "@/lib/guard";

// Metode pembayaran sesuai database
const METODE = ["tunai", "transfer"] as const;

const pilihMetodeSchema = z.object({
  reservasi_id: z.string().uuid(),
  metode: z.enum(METODE),
});

const catatPembayaranSchema = z.object({
  reservasi_id: z.string().uuid(),
});

/**
 * Pelanggan memilih metode pembayaran.
 * Status awal pembayaran adalah belum_bayar.
 */
export async function pilihMetodePembayaran(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  const p = pilihMetodeSchema.safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const { reservasi_id, metode } = p.data;

  const reservasi = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: {
      pelanggan_id: true,
      total_biaya: true,
      status: true,
    },
  });

  if (
    !reservasi ||
    reservasi.pelanggan_id !== a.session.userId
  ) {
    return {
      ok: false as const,
      error: "Reservasi tidak ditemukan.",
    };
  }

  if (
    reservasi.status === "dibatalkan" ||
    reservasi.status === "selesai"
  ) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah tidak aktif.",
    };
  }

  const pembayaranLunas = await prisma.pembayaran.findFirst({
    where: {
      reservasi_id,
      status: "lunas",
    },
    select: { id: true },
  });

  if (pembayaranLunas) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah dibayar.",
    };
  }

  const pembayaranMenunggu = await prisma.pembayaran.findFirst({
    where: {
      reservasi_id,
      status: "belum_bayar",
    },
    select: { id: true },
  });

  if (pembayaranMenunggu) {
    await prisma.pembayaran.update({
      where: { id: pembayaranMenunggu.id },
      data: { metode },
    });
  } else {
    await prisma.pembayaran.create({
      data: {
        reservasi_id,
        jumlah: reservasi.total_biaya,
        metode,
        status: "belum_bayar",
      },
    });
  }

  return {
    ok: true as const,
    data: null,
  };
}

/**
 * Admin menandai pembayaran sebagai lunas.
 * Digunakan untuk fitur Mark as Paid.
 */
export async function catatPembayaran(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = catatPembayaranSchema.safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const { reservasi_id } = p.data;

  const reservasi = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: {
      id: true,
      status: true,
      total_biaya: true,
    },
  });

  if (!reservasi) {
    return {
      ok: false as const,
      error: "Reservasi tidak ditemukan.",
    };
  }

  if (
    reservasi.status === "dibatalkan" ||
    reservasi.status === "selesai"
  ) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah tidak aktif.",
    };
  }

  const pembayaran = await prisma.pembayaran.findFirst({
    where: { reservasi_id },
    orderBy: { created_at: "desc" },
  });

  if (!pembayaran) {
    return {
      ok: false as const,
      error: "Data pembayaran belum tersedia.",
    };
  }

  if (pembayaran.status === "lunas") {
    return {
      ok: false as const,
      error: "Pembayaran sudah berstatus lunas.",
    };
  }

  await prisma.pembayaran.update({
    where: { id: pembayaran.id },
    data: {
      status: "lunas",
    },
  });

  return {
    ok: true as const,
    data: null,
  };
}
