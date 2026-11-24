"use server";

import { prisma } from "@/lib/db";
import { butuhRole } from "@/lib/guard";
import { pindahStatus } from "@/lib/status";
import { formatJam, timeKeMenit } from "@/lib/waktu";

async function stafDariAkun(userId: string) {
  return prisma.staf.findUnique({ where: { pengguna_id: userId }, select: { id: true } });
}

export async function lihatTugasSaya() {
  const a = await butuhRole("staf");
  if (!a.ok) return a;
  const staf = await stafDariAkun(a.session.userId);
  if (!staf) return { ok: false as const, error: "Akun ini belum terdaftar sebagai staf" };

  const list = await prisma.reservasi.findMany({
    where: { staf_id: staf.id },
    include: {
      layanan: { select: { nama: true } },
      pengguna: { select: { nama: true, no_hp: true } },
    },
    orderBy: [{ tanggal: "asc" }, { jam_mulai: "asc" }],
  });

  return {
    ok: true as const,
    data: list.map((r) => ({
      id: r.id,
      pelanggan: r.pengguna.nama,
      no_hp: r.pengguna.no_hp,
      layanan: r.layanan.nama,
      tanggal: r.tanggal.toISOString().slice(0, 10),
      jam_mulai: formatJam(timeKeMenit(r.jam_mulai)),
      jam_selesai: formatJam(timeKeMenit(r.jam_selesai)),
      status: r.status,
    })),
  };
}

async function ubah(id: string, ke: string) {
  const a = await butuhRole("staf");
  if (!a.ok) return a;
  const staf = await stafDariAkun(a.session.userId);
  if (!staf) return { ok: false as const, error: "Akun ini belum terdaftar sebagai staf" };
  return pindahStatus(id, ke, { stafId: staf.id });
}

export async function mulaiLayanan(id: string) {
  return ubah(id, "sedang_dikerjakan");
}

export async function selesaikanLayanan(id: string) {
  return ubah(id, "selesai");
}