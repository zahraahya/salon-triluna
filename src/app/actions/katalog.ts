
"use server";

import { prisma } from "@/lib/db";

const fotoStafFallback: Record<string, string> = {
  "Siti Rahma":
    "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=300&h=300&fit=crop&crop=faces",
  "Budi Santoso":
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop&crop=faces",
  "Dewi Lestari":
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&h=300&fit=crop&crop=faces",
};

export async function daftarLayanan() {
  return prisma.layanan.findMany({
    where: { aktif: true },
    orderBy: { nama: "asc" },
  });
}

export async function daftarStafUntukLayanan(layananId: string) {
  const staf = await prisma.staf.findMany({
    where: {
      staf_layanan: {
        some: { layanan_id: layananId },
      },
    },
    select: {
      id: true,
      nama: true,
      foto_url: true,
    },
  });

  return staf.map((item) => ({
    ...item,
    foto_url: item.foto_url || fotoStafFallback[item.nama] || null,
  }));
}

export async function daftarGaleri() {
  return prisma.galeri.findMany();
}
