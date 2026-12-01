
"use server";

import { prisma } from "@/lib/db";

const fotoStafFallback: Record<string, string> = {
  Rina: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=300&h=300&fit=crop&crop=faces",
  Dewi: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop&crop=faces",
  Maya: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces",
};

function kategoriLayanan(nama: string) {
  const n = nama.toLowerCase();

  if (/manicure|pedicure|kuku|nail/.test(n)) return "Kuku";
  if (/facial|wajah|skin/.test(n)) return "Wajah";

  return "Rambut";
}

export async function daftarLayanan() {
  const list = await prisma.layanan.findMany({
    where: { aktif: true },
    orderBy: { nama: "asc" },
  });

  return list.map((l) => ({
    ...l,
    kategori: kategoriLayanan(l.nama),
  }));
}

export async function daftarStafUntukLayanan(
  layananIds: string | string[]
) {
  const ids = [...new Set(
    (Array.isArray(layananIds) ? layananIds : [layananIds]).filter(Boolean)
  )];

  if (ids.length === 0) return [];

  const staf = await prisma.staf.findMany({
    where: {
      AND: ids.map((layananId) => ({
        staf_layanan: {
          some: {
            layanan_id: layananId,
          },
        },
      })),
    },
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nama: true,
      foto_url: true,
      staf_layanan: {
        select: {
          layanan: {
            select: {
              id: true,
              nama: true,
            },
          },
        },
      },
    },
  });

  return staf.map((s) => ({
    id: s.id,
    nama: s.nama,
    foto_url: s.foto_url || fotoStafFallback[s.nama] || null,
    keahlian: s.staf_layanan.map((x) => x.layanan.nama),
  }));
}

export async function daftarGaleri() {
  return prisma.galeri.findMany();
}
