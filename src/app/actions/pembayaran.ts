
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

const PERSEN_DP = 30;

function hitungDP(total: number) {
  return Math.ceil((total * PERSEN_DP) / 100);
}

const pilihMetodeSchema = z.object({
  reservasi_id: z.string().uuid(),
  metode: z.enum(["tunai"]),
});

const catatPembayaranSchema = z.object({
  reservasi_id: z.string().uuid(),
});

/**
 * Menyimpan pilihan pembayaran tunai.
 * Nominal pembayaran awal adalah DP 30%.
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

  if (!reservasi || reservasi.pelanggan_id !== a.session.userId) {
    return { ok: false as const, error: "Reservasi tidak ditemukan." };
  }

  if (
    reservasi.status === "dibatalkan" ||
    reservasi.status === "selesai"
  ) {
    return { ok: false as const, error: "Reservasi ini sudah tidak aktif." };
  }

  if (reservasi.total_biaya <= 0) {
    return { ok: false as const, error: "Total biaya tidak valid." };
  }

  const pembayaranLunas = await prisma.pembayaran.findMany({
    where: { reservasi_id, status: "lunas" },
    select: { jumlah: true },
  });

  const totalTerbayar = pembayaranLunas.reduce(
    (total, item) => total + item.jumlah,
    0
  );

  if (totalTerbayar >= reservasi.total_biaya) {
    return { ok: false as const, error: "Reservasi ini sudah lunas." };
  }

  const dp = hitungDP(reservasi.total_biaya);

  const pembayaranMenunggu = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "belum_bayar" },
    select: { id: true },
  });

  if (pembayaranMenunggu) {
    await prisma.pembayaran.update({
      where: { id: pembayaranMenunggu.id },
      data: { metode, jumlah: dp },
    });
  } else {
    await prisma.pembayaran.create({
      data: {
        reservasi_id,
        jumlah: dp,
        metode,
        status: "belum_bayar",
      },
    });
  }

  return {
    ok: true as const,
    data: { dp, sisa: reservasi.total_biaya - dp },
  };
}

/**
 * Membuat transaksi Midtrans sebesar DP 30%.
 */
export async function buatPembayaranMidtrans(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  if (!midtransSiap()) {
    return {
      ok: false as const,
      error: "Pembayaran online belum dikonfigurasi.",
    };
  }

  const p = z.object({
    reservasi_id: z.string().uuid(),
  }).safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const { reservasi_id } = p.data;

  const r = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: {
      pelanggan_id: true,
      total_biaya: true,
      status: true,
      layanan: { select: { nama: true } },
      pengguna: {
        select: {
          nama: true,
          email: true,
          no_hp: true,
        },
      },
    },
  });

  if (!r || r.pelanggan_id !== a.session.userId) {
    return { ok: false as const, error: "Reservasi tidak ditemukan." };
  }

  if (
    r.status === "dibatalkan" ||
    r.status === "selesai"
  ) {
    return { ok: false as const, error: "Reservasi ini sudah tidak aktif." };
  }

  if (r.total_biaya <= 0) {
    return { ok: false as const, error: "Total biaya tidak valid." };
  }

  const pembayaranLunas = await prisma.pembayaran.findMany({
    where: { reservasi_id, status: "lunas" },
    select: { jumlah: true },
  });

  const totalTerbayar = pembayaranLunas.reduce(
    (total, item) => total + item.jumlah,
    0
  );

  if (totalTerbayar >= r.total_biaya) {
    return { ok: false as const, error: "Reservasi ini sudah lunas." };
  }

  const dp = hitungDP(r.total_biaya);

  const menunggu = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "belum_bayar" },
    select: { id: true },
  });

  const pembayaran = menunggu
    ? await prisma.pembayaran.update({
        where: { id: menunggu.id },
        data: {
          metode: "transfer",
          jumlah: dp,
        },
      })
    : await prisma.pembayaran.create({
        data: {
          reservasi_id,
          jumlah: dp,
          metode: "transfer",
          status: "belum_bayar",
        },
      });

  const orderId = buatOrderId(pembayaran.id);

  const token = await buatSnapToken({
    orderId,
    jumlah: pembayaran.jumlah,
    namaItem: `DP ${PERSEN_DP}% - ${r.layanan.nama}`,
    pelanggan: {
      nama: r.pengguna.nama,
      email: r.pengguna.email,
      noHp: r.pengguna.no_hp,
    },
  });

  if (!token) {
    return {
      ok: false as const,
      error: "Gagal menghubungi Midtrans.",
    };
  }

  return {
    ok: true as const,
    data: {
      token,
      order_id: orderId,
      dp: pembayaran.jumlah,
      total: r.total_biaya,
      sisa: r.total_biaya - pembayaran.jumlah,
    },
  };
}

/**
 * Status transaksi diverifikasi melalui server Midtrans.
 */
export async function sinkronPembayaran(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  const p = z.object({
    order_id: z.string().max(60),
  }).safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const { order_id } = p.data;

  if (!orderIdValid(order_id)) {
    return { ok: false as const, error: "Order tidak valid." };
  }

  const pembayaran = await prisma.pembayaran.findUnique({
    where: { id: pembayaranIdDariOrderId(order_id) },
    select: {
      reservasi: {
        select: { pelanggan_id: true },
      },
    },
  });

  if (
    !pembayaran ||
    pembayaran.reservasi.pelanggan_id !== a.session.userId
  ) {
    return { ok: false as const, error: "Pembayaran tidak ditemukan." };
  }

  const hasil = await terapkanStatusMidtrans(order_id);

  if (!hasil.ok) {
    return { ok: false as const, error: hasil.error };
  }

  return {
    ok: true as const,
    data: { status: hasil.status },
  };
}

/**
 * Admin mencatat pembayaran yang diterima.
 * Jika DP sudah lunas dan tidak ada transaksi menunggu,
 * transaksi berikutnya digunakan untuk sisa tagihan.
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
      total_biaya: true,
      status: true,
    },
  });

  if (!reservasi) {
    return { ok: false as const, error: "Reservasi tidak ditemukan." };
  }

  if (
    reservasi.status === "dibatalkan" ||
    reservasi.status === "selesai"
  ) {
    return { ok: false as const, error: "Reservasi ini sudah tidak aktif." };
  }

  const lunas = await prisma.pembayaran.findMany({
    where: { reservasi_id, status: "lunas" },
    select: { jumlah: true },
  });

  const totalTerbayar = lunas.reduce(
    (total, item) => total + item.jumlah,
    0
  );

  if (totalTerbayar >= reservasi.total_biaya) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah lunas.",
    };
  }

  const menunggu = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "belum_bayar" },
    select: { id: true, jumlah: true },
  });

  if (menunggu) {
    await prisma.pembayaran.update({
      where: { id: menunggu.id },
      data: {
        status: "lunas",
        dibayar_pada: new Date(),
      },
    });
  } else {
    const sisa = reservasi.total_biaya - totalTerbayar;

    await prisma.pembayaran.create({
      data: {
        reservasi_id,
        jumlah: sisa,
        metode: "tunai",
        status: "lunas",
        dibayar_pada: new Date(),
      },
    });
  }

  return { ok: true as const, data: null };
}
