"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { butuhRole, dataTidakValid } from "@/lib/guard";
import { pindahStatus, STATUS } from "@/lib/status";
import { JENIS_KELAMIN } from "@/lib/zod";
import { formatJam, menitKeTime, parseJam, timeKeMenit } from "@/lib/waktu";

const METODE_BAYAR = ["tunai", "transfer"] as const;
const STATUS_LUNAS = "lunas";

const id = z.string().uuid();
const tgl = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD");
const jam = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam HH:MM");

/* ---------- RESERVASI ---------- */

export async function semuaReservasi(input?: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = z.object({
    kata: z.string().trim().max(100).optional(),
    status: z.enum(STATUS).optional(),
    halaman: z.number().int().min(1).default(1),
  }).safeParse(input ?? {});

  if (!p.success) return dataTidakValid(p.error);

  const { kata, status, halaman } = p.data;
  const UKURAN = 10;

  const where = {
    ...(status ? { status } : {}),
    ...(kata ? {
      OR: [
        { pengguna: { nama: { contains: kata, mode: "insensitive" as const } } },
        { layanan: { nama: { contains: kata, mode: "insensitive" as const } } },
        { staf: { nama: { contains: kata, mode: "insensitive" as const } } },
      ],
    } : {}),
  };

  // Jalankan bergantian untuk mengurangi lonjakan koneksi.
  const total = await prisma.reservasi.count({ where });

  const list = await prisma.reservasi.findMany({
    where,
    include: {
      pengguna: { select: { nama: true } },
      layanan: { select: { nama: true } },
      staf: { select: { nama: true } },
      pembayaran: {
        select: {
          jumlah: true,
          status: true,
          metode: true,
        },
      },
    },
    orderBy: [{ tanggal: "desc" }, { jam_mulai: "desc" }],
    skip: (halaman - 1) * UKURAN,
    take: UKURAN,
  });

  return {
    ok: true as const,
    data: {
      total,
      halaman,
      total_halaman: Math.max(1, Math.ceil(total / UKURAN)),
      items: list.map((r) => {
        const lunasList = r.pembayaran.filter(
          (b) => b.status === STATUS_LUNAS
        );

        const terbayar = lunasList.reduce(
          (jumlah, b) => jumlah + b.jumlah,
          0
        );

        const metode = (lunasList[0] ?? r.pembayaran[0])?.metode ?? null;

        return {
          id: r.id,
          pelanggan: r.pengguna.nama,
          layanan: r.layanan.nama,
          staf: r.staf.nama,
          tanggal: r.tanggal.toISOString().slice(0, 10),
          jam_mulai: formatJam(timeKeMenit(r.jam_mulai)),
          jam_selesai: formatJam(timeKeMenit(r.jam_selesai)),
          status: r.status,
          total_biaya: r.total_biaya,
          terbayar,
          metode,
          lunas: r.total_biaya > 0 && terbayar >= r.total_biaya,
        };
      }),
    },
  };
}

export async function konfirmasiReservasi(reservasiId: string) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  return pindahStatus(reservasiId, "dikonfirmasi");
}

/* ---------- PEMBAYARAN & REKAP ---------- */

export async function catatPembayaran(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = z.object({
    reservasi_id: id,
    jumlah: z.number().int().min(1, "Jumlah minimal 1"),
    metode: z.enum(METODE_BAYAR),
  }).safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const { reservasi_id, jumlah, metode } = p.data;

  const r = await prisma.reservasi.findUnique({
    where: { id: reservasi_id },
    select: { total_biaya: true, status: true },
  });

  if (!r) {
    return { ok: false as const, error: "Reservasi tidak ditemukan" };
  }

  if (r.status === "dibatalkan") {
    return { ok: false as const, error: "Reservasi sudah dibatalkan" };
  }

  const sudah = await prisma.pembayaran.aggregate({
    where: { reservasi_id, status: STATUS_LUNAS },
    _sum: { jumlah: true },
  });

  const terbayar = sudah._sum.jumlah ?? 0;

  if (terbayar + jumlah > r.total_biaya) {
    return {
      ok: false as const,
      error: `Melebihi total biaya (total ${r.total_biaya}, sudah dibayar ${terbayar})`,
    };
  }

  const dataLunas = {
    jumlah,
    metode,
    status: STATUS_LUNAS,
    dibayar_pada: new Date(),
  };

  const menunggu = await prisma.pembayaran.findFirst({
    where: { reservasi_id, status: "belum_bayar" },
    select: { id: true },
  });

  const bayar = menunggu
    ? await prisma.pembayaran.update({
        where: { id: menunggu.id },
        data: dataLunas,
      })
    : await prisma.pembayaran.create({
        data: { reservasi_id, ...dataLunas },
      });

  return { ok: true as const, data: { id: bayar.id } };
}

export async function rekapTransaksi(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = z.object({ dari: tgl, sampai: tgl }).safeParse(input);
  if (!p.success) return dataTidakValid(p.error);

  const { dari, sampai } = p.data;

  if (sampai < dari) {
    return {
      ok: false as const,
      error: "Tanggal akhir sebelum tanggal awal",
    };
  }

  const awal = new Date(`${dari}T00:00:00+07:00`);
  const akhirEksklusif = new Date(`${sampai}T00:00:00+07:00`);
  akhirEksklusif.setUTCDate(akhirEksklusif.getUTCDate() + 1);

  const where = {
    status: STATUS_LUNAS,
    dibayar_pada: {
      gte: awal,
      lt: akhirEksklusif,
    },
  };

  const hasil = await prisma.pembayaran.aggregate({
    where,
    _sum: { jumlah: true },
    _count: { _all: true },
  });

  const daftar = await prisma.pembayaran.findMany({
    where,
    include: {
      reservasi: {
        include: {
          pengguna: { select: { nama: true } },
          layanan: { select: { nama: true } },
          staf: { select: { nama: true } },
        },
      },
    },
    orderBy: { dibayar_pada: "desc" },
  });

  return {
    ok: true as const,
    data: {
      total_pendapatan: hasil._sum.jumlah ?? 0,
      jumlah_transaksi: hasil._count._all,
      items: daftar.map((b) => ({
        id: b.id,
        tanggal: b.dibayar_pada ? b.dibayar_pada.toISOString() : null,
        pelanggan: b.reservasi.pengguna.nama,
        layanan: b.reservasi.layanan.nama,
        staf: b.reservasi.staf.nama,
        jumlah: b.jumlah,
        metode: b.metode,
        status: b.status,
        reservasi_id: b.reservasi_id,
      })),
    },
  };
}

/* ---------- LAYANAN ---------- */

const layananSchema = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi"),
  deskripsi: z.string().trim().optional(),
  harga: z.number().int().min(0, "Harga tidak boleh negatif"),
  durasi_menit: z.number().int().min(5, "Durasi minimal 5 menit").max(600),
  aktif: z.boolean().optional(),
});

export async function tambahLayanan(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = layananSchema.safeParse(input);
  if (!p.success) return dataTidakValid(p.error);

  if (await prisma.layanan.findUnique({ where: { nama: p.data.nama } })) {
    return { ok: false as const, error: "Nama layanan sudah ada" };
  }

  const l = await prisma.layanan.create({
    data: { ...p.data, deskripsi: p.data.deskripsi || null },
  });

  return { ok: true as const, data: { id: l.id } };
}

export async function ubahLayanan(layananId: string, input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  if (!id.safeParse(layananId).success) {
    return { ok: false as const, error: "Layanan tidak ditemukan" };
  }

  const p = layananSchema.safeParse(input);
  if (!p.success) return dataTidakValid(p.error);

  const kembar = await prisma.layanan.findUnique({
    where: { nama: p.data.nama },
  });

  if (kembar && kembar.id !== layananId) {
    return { ok: false as const, error: "Nama layanan sudah ada" };
  }

  const ada = await prisma.layanan.findUnique({
    where: { id: layananId },
  });

  if (!ada) {
    return { ok: false as const, error: "Layanan tidak ditemukan" };
  }

  await prisma.layanan.update({
    where: { id: layananId },
    data: { ...p.data, deskripsi: p.data.deskripsi || null },
  });

  return { ok: true as const, data: null };
}

export async function hapusLayanan(layananId: string) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  if (!id.safeParse(layananId).success) {
    return { ok: false as const, error: "Layanan tidak ditemukan" };
  }

  const dipakai = await prisma.reservasi.count({
    where: { layanan_id: layananId },
  });

  if (dipakai > 0) {
    await prisma.layanan.update({
      where: { id: layananId },
      data: { aktif: false },
    });

    return { ok: true as const, data: { dinonaktifkan: true } };
  }

  await prisma.layanan.delete({ where: { id: layananId } });

  return { ok: true as const, data: { dinonaktifkan: false } };
}

/* ---------- STAF ---------- */

export async function tambahStaf(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = z.object({
    nama: z.string().trim().min(2),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8, "Password minimal 8 karakter"),
    jenis_kelamin: z.enum(JENIS_KELAMIN),
    no_hp: z.string().trim().regex(/^[0-9+]{8,15}$/, "No HP tidak valid").optional(),
    foto_url: z.string().trim().url().optional(),
    layanan_ids: z.array(id).default([]),
  }).safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const d = p.data;

  if (await prisma.pengguna.findUnique({ where: { email: d.email } })) {
    return { ok: false as const, error: "Email sudah dipakai" };
  }

  const u = await prisma.pengguna.create({
    data: {
      nama: d.nama,
      email: d.email,
      password_hash: await bcrypt.hash(d.password, 10),
      jenis_kelamin: d.jenis_kelamin,
      no_hp: d.no_hp ?? null,
      jenis_akun: "staf",
      staf: {
        create: {
          nama: d.nama,
          foto_url: d.foto_url ?? null,
          staf_layanan: {
            create: d.layanan_ids.map((lid) => ({
              layanan: { connect: { id: lid } },
            })),
          },
        },
      },
    },
    include: { staf: { select: { id: true } } },
  });

  return { ok: true as const, data: { staf_id: u.staf?.id } };
}

export async function ubahStaf(stafId: string, input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  if (!id.safeParse(stafId).success) {
    return { ok: false as const, error: "Staf tidak ditemukan" };
  }

  const p = z.object({
    nama: z.string().trim().min(2),
    foto_url: z.string().trim().url().optional(),
    layanan_ids: z.array(id),
  }).safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  if (!(await prisma.staf.findUnique({ where: { id: stafId } }))) {
    return { ok: false as const, error: "Staf tidak ditemukan" };
  }

  await prisma.$transaction([
    prisma.staf_layanan.deleteMany({ where: { staf_id: stafId } }),
    prisma.staf.update({
      where: { id: stafId },
      data: {
        nama: p.data.nama,
        foto_url: p.data.foto_url ?? null,
        staf_layanan: {
          create: p.data.layanan_ids.map((lid) => ({
            layanan: { connect: { id: lid } },
          })),
        },
      },
    }),
  ]);

  return { ok: true as const, data: null };
}

export async function hapusStaf(stafId: string) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  if (!id.safeParse(stafId).success) {
    return { ok: false as const, error: "Staf tidak ditemukan" };
  }

  const staf = await prisma.staf.findUnique({
    where: { id: stafId },
    select: { pengguna_id: true },
  });

  if (!staf) {
    return { ok: false as const, error: "Staf tidak ditemukan" };
  }

  if (await prisma.reservasi.count({ where: { staf_id: stafId } }) > 0) {
    return {
      ok: false as const,
      error: "Staf sudah punya reservasi, tidak bisa dihapus",
    };
  }

  await prisma.$transaction([
    prisma.staf.delete({ where: { id: stafId } }),
    prisma.pengguna.delete({ where: { id: staf.pengguna_id } }),
  ]);

  return { ok: true as const, data: null };
}

/* ---------- JAM KERJA STAF ---------- */

export async function aturJamKerja(input: unknown) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  const p = z.object({
    staf_id: id,
    hari: z.number().int().min(0).max(6),
    jam_mulai: jam,
    jam_selesai: jam,
  }).safeParse(input);

  if (!p.success) return dataTidakValid(p.error);

  const { staf_id, hari, jam_mulai, jam_selesai } = p.data;

  if (parseJam(jam_selesai) <= parseJam(jam_mulai)) {
    return {
      ok: false as const,
      error: "Jam selesai harus setelah jam mulai",
    };
  }

  if (!(await prisma.staf.findUnique({ where: { id: staf_id } }))) {
    return { ok: false as const, error: "Staf tidak ditemukan" };
  }

  const data = {
    jam_mulai: menitKeTime(parseJam(jam_mulai)),
    jam_selesai: menitKeTime(parseJam(jam_selesai)),
  };

  await prisma.jam_kerja_staf.upsert({
    where: { staf_id_hari: { staf_id, hari } },
    create: { staf_id, hari, ...data },
    update: data,
  });

  return { ok: true as const, data: null };
}

export async function hapusJamKerja(stafId: string, hari: number) {
  const a = await butuhRole("admin");
  if (!a.ok) return a;

  if (
    !id.safeParse(stafId).success ||
    !Number.isInteger(hari) ||
    hari < 0 ||
    hari > 6
  ) {
    return { ok: false as const, error: "Data tidak valid" };
  }

  await prisma.jam_kerja_staf.deleteMany({
    where: { staf_id: stafId, hari },
  });

  return { ok: true as const, data: null };
}