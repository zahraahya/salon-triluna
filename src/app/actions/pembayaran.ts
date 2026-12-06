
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

const reservasiSchema = z.object({
  reservasi_id: z.string().uuid(),
});

const catatPembayaranSchema = reservasiSchema;

/**
 * Pembayaran DP pelanggan wajib menggunakan Midtrans.
 * Fungsi ini dipertahankan untuk kompatibilitas dengan pemanggilan lama,
 * tetapi tidak lagi menyimpan pilihan pembayaran tunai atau transfer manual.
 */
export async function pilihMetodePembayaran(input: unknown) {
  const a = await butuhRole("pelanggan");
  if (!a.ok) return a;

  const p = reservasiSchema.safeParse(input);
  if (!p.success) return dataTidakValid(p.error);

  return {
    ok: false as const,
    error:
      "Pembayaran DP wajib dilakukan melalui Midtrans. Silakan gunakan tombol Bayar DP.",
  };
}

/**
 * Membuat transaksi Midtrans untuk pembayaran DP sebesar 30%.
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

  const p = reservasiSchema.safeParse(input);
  if (!p.success) return dataTidakValid(p.error);

  const { reservasi_id } = p.data;

  const r = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: {
      pelanggan_id: true,
      total_biaya: true,
      status: true,
      layanan: {
        select: { nama: true },
      },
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
    return {
      ok: false as const,
      error: "Reservasi tidak ditemukan.",
    };
  }

  if (
    r.status === "dibatalkan" ||
    r.status === "selesai"
  ) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah tidak aktif.",
    };
  }

  if (r.total_biaya <= 0) {
    return {
      ok: false as const,
      error: "Total biaya tidak valid.",
    };
  }

  const pembayaranLunas = await prisma.pembayaran.findMany({
    where: {
      reservasi_id,
      status: "lunas",
    },
    select: {
      jumlah: true,
    },
  });

  const totalTerbayar = pembayaranLunas.reduce(
    (total, item) => total + item.jumlah,
    0
  );

  if (totalTerbayar >= r.total_biaya) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah lunas.",
    };
  }

  const dp = hitungDP(r.total_biaya);

  // Jangan membuat transaksi DP baru jika DP sudah dibayar sebagian.
  if (totalTerbayar > 0) {
    return {
      ok: false as const,
      error:
        "Pembayaran untuk reservasi ini sudah tercatat. Silakan periksa status pembayaran.",
    };
  }

  const menunggu = await prisma.pembayaran.findFirst({
    where: {
      reservasi_id,
      status: "belum_bayar",
    },
    select: {
      id: true,
      jumlah: true,
    },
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

  let token: string | null;

  try {
    token = await buatSnapToken({
      orderId,
      jumlah: pembayaran.jumlah,
      namaItem: `DP ${PERSEN_DP}% - ${r.layanan.nama}`,
      pelanggan: {
        nama: r.pengguna.nama,
        email: r.pengguna.email,
        noHp: r.pengguna.no_hp,
      },
    });
  } catch (error) {
    console.error("Gagal membuat token Midtrans:", error);

    return {
      ok: false as const,
      error: "Gagal menghubungi Midtrans. Silakan coba lagi.",
    };
  }

  if (!token) {
    return {
      ok: false as const,
      error: "Gagal menghubungi Midtrans. Silakan coba lagi.",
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
 * Memverifikasi status pembayaran DP melalui server Midtrans.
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
    return {
      ok: false as const,
      error: "Order tidak valid.",
    };
  }

  const pembayaran = await prisma.pembayaran.findUnique({
    where: {
      id: pembayaranIdDariOrderId(order_id),
    },
    select: {
      reservasi: {
        select: {
          pelanggan_id: true,
        },
      },
    },
  });

  if (
    !pembayaran ||
    pembayaran.reservasi.pelanggan_id !== a.session.userId
  ) {
    return {
      ok: false as const,
      error: "Pembayaran tidak ditemukan.",
    };
  }

  const hasil = await terapkanStatusMidtrans(order_id);

  if (!hasil.ok) {
    return {
      ok: false as const,
      error: hasil.error,
    };
  }

  return {
    ok: true as const,
    data: {
      status: hasil.status,
    },
  };
}

/**
 * Admin mencatat pembayaran sisa tagihan setelah pembayaran diterima.
 * Transaksi DP yang masih menunggu tidak boleh otomatis ditandai lunas.
 */
export async function catatPembayaran(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = catatPembayaranSchema.safeParse(input);
  if (!p.success) return dataTidakValid(p.error);

  const { reservasi_id } = p.data;

  const reservasi = await prisma.reservasi.findUnique({
    where: {
      id: reservasi_id,
    },
    select: {
      id: true,
      total_biaya: true,
      status: true,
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

  const pembayaranLunas = await prisma.pembayaran.findMany({
    where: {
      reservasi_id,
      status: "lunas",
    },
    select: {
      jumlah: true,
    },
  });

  const totalTerbayar = pembayaranLunas.reduce(
    (total, item) => total + item.jumlah,
    0
  );

  if (totalTerbayar >= reservasi.total_biaya) {
    return {
      ok: false as const,
      error: "Reservasi ini sudah lunas.",
    };
  }

  // Sisa pembayaran tidak boleh dicatat sebelum DP lunas.
  if (totalTerbayar === 0) {
    return {
      ok: false as const,
      error:
        "DP 30% harus berhasil dibayar melalui Midtrans terlebih dahulu.",
    };
  }

  // Pastikan tidak ada transaksi pembayaran yang masih menunggu.
  const menunggu = await prisma.pembayaran.findFirst({
    where: {
      reservasi_id,
      status: "belum_bayar",
    },
    select: {
      id: true,
    },
  });

  if (menunggu) {
    return {
      ok: false as const,
      error:
        "Masih ada transaksi pembayaran yang belum selesai. Periksa statusnya terlebih dahulu.",
    };
  }

  const sisa = reservasi.total_biaya - totalTerbayar;

  if (sisa <= 0) {
    return {
      ok: false as const,
      error: "Tidak ada sisa tagihan yang perlu dibayar.",
    };
  }

  // Fungsi ini dipanggil admin setelah sisa pembayaran benar-benar diterima.
  await prisma.pembayaran.create({
    data: {
      reservasi_id,
      jumlah: sisa,
      metode: "tunai",
      status: "lunas",
      dibayar_pada: new Date(),
    },
  });

  return {
    ok: true as const,
    data: null,
  };
}
