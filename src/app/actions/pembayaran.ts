
"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { butuhRole, dataTidakValid } from "@/lib/guard";
import {
  buatOrderId,
  buatSnapToken,
  midtransSiap,
  orderIdValid,
  pembayaranIdDariOrderId,
  terapkanStatusMidtrans,
} from "@/lib/midtrans";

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
<<<<<<< HEAD
 * Pelanggan memilih cara bayar manual. Pembayaran dicatat berstatus "belum_bayar".
 * Admin yang mengubahnya jadi "lunas" lewat catatPembayaran.
=======
 * Pelanggan memilih metode pembayaran.
 * Status awal pembayaran adalah belum_bayar.
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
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

<<<<<<< HEAD
  return { ok: true as const, data: null };
}

/**
 * Pembayaran online lewat Midtrans (sandbox).
 * Mengembalikan token untuk membuka popup pembayaran di browser.
 */
export async function buatPembayaranMidtrans(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  if (!midtransSiap()) {
    return { ok: false as const, error: "Pembayaran online belum dikonfigurasi" };
  }

  const p = z.object({ reservasi_id: z.string().uuid() }).safeParse(input);
  if (!p.success) return dataTidakValid(p.error);
  const { reservasi_id } = p.data;

  const r = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: {
      pelanggan_id: true,
      total_biaya: true,
      status: true,
      layanan: { select: { nama: true } },
      pengguna: { select: { nama: true, email: true, no_hp: true } },
    },
  });
  if (!r || r.pelanggan_id !== a.session.userId) {
    return { ok: false as const, error: "Reservasi tidak ditemukan" };
  }
  if (r.status === "dibatalkan" || r.status === "selesai") {
    return { ok: false as const, error: "Reservasi ini sudah tidak aktif" };
  }
  if (r.total_biaya <= 0) {
    return { ok: false as const, error: "Total biaya tidak valid" };
  }

  const lunas = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "lunas" },
    select: { id: true },
  });
  if (lunas) return { ok: false as const, error: "Reservasi ini sudah dibayar" };

  // Pakai baris "belum_bayar" yang sudah ada, atau buat baru
  const menunggu = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "belum_bayar" },
    select: { id: true },
  });

  const pembayaran = menunggu
    ? await prisma.pembayaran.update({
        where: { id: menunggu.id },
        data: { metode: "transfer", jumlah: r.total_biaya },
      })
    : await prisma.pembayaran.create({
        data: {
          reservasi_id,
          jumlah: r.total_biaya,
          metode: "transfer",
          status: "belum_bayar",
        },
      });

  const orderId = buatOrderId(pembayaran.id);
  const token = await buatSnapToken({
    orderId,
    jumlah: pembayaran.jumlah, // dari database, bukan dari browser
    namaItem: r.layanan.nama,
    pelanggan: { nama: r.pengguna.nama, email: r.pengguna.email, noHp: r.pengguna.no_hp },
  });
  if (!token) return { ok: false as const, error: "Gagal menghubungi Midtrans" };

  return { ok: true as const, data: { token, order_id: orderId } };
}

/**
 * Dipanggil browser setelah popup selesai. Server bertanya langsung ke Midtrans,
 * jadi status lunas tidak bisa dipalsukan dari browser.
 */
export async function sinkronPembayaran(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  const p = z.object({ order_id: z.string().max(60) }).safeParse(input);
  if (!p.success) return dataTidakValid(p.error);
  const { order_id } = p.data;

  if (!orderIdValid(order_id)) {
    return { ok: false as const, error: "Order tidak valid" };
  }

  // Pastikan pembayaran ini milik pelanggan yang sedang login
  const pembayaran = await prisma.pembayaran.findUnique({
    where: { id: pembayaranIdDariOrderId(order_id) },
    select: { reservasi: { select: { pelanggan_id: true } } },
  });
  if (!pembayaran || pembayaran.reservasi.pelanggan_id !== a.session.userId) {
    return { ok: false as const, error: "Pembayaran tidak ditemukan" };
  }

  const hasil = await terapkanStatusMidtrans(order_id);
  if (!hasil.ok) return { ok: false as const, error: hasil.error };

  return { ok: true as const, data: { status: hasil.status } };
}
=======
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
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
