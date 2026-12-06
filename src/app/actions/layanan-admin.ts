
"use server";

import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import { butuhRole } from "@/lib/guard";
import { supabaseStorage } from "@/lib/supabase-storage";

const BUCKET = "layanan";
const BATAS_FOTO = 5 * 1024 * 1024;

const TIPE_FOTO: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function daftarSemuaLayananAdmin() {
  const admin = await butuhRole("admin");
  if (!admin.ok) return admin;

  const data = await prisma.layanan.findMany({
    orderBy: { nama: "asc" },
  });

  return { ok: true as const, data };
}

export async function unggahFotoLayanan(
  layananId: string,
  formData: FormData
) {
  const admin = await butuhRole("admin");
  if (!admin.ok) return admin;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(layananId)) {
    return { ok: false as const, error: "ID layanan tidak valid." };
  }

  const layanan = await prisma.layanan.findUnique({
    where: { id: layananId },
    select: { id: true },
  });

  if (!layanan) {
    return { ok: false as const, error: "Layanan tidak ditemukan." };
  }

  const file = formData.get("foto");

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Pilih foto terlebih dahulu." };
  }

  if (!TIPE_FOTO[file.type]) {
    return {
      ok: false as const,
      error: "Format foto harus JPG, PNG, atau WEBP.",
    };
  }

  if (file.size > BATAS_FOTO) {
    return {
      ok: false as const,
      error: "Ukuran foto maksimal 5 MB.",
    };
  }

  const namaFile = `${layananId}/${randomUUID()}.${TIPE_FOTO[file.type]}`;

  const { error: uploadError } = await supabaseStorage.storage
    .from(BUCKET)
    .upload(namaFile, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false as const,
      error: "Gagal mengunggah foto. Periksa konfigurasi Storage.",
    };
  }

  const { data } = supabaseStorage.storage
    .from(BUCKET)
    .getPublicUrl(namaFile);

  try {
    await prisma.layanan.update({
      where: { id: layananId },
      data: { foto_url: data.publicUrl },
    });
  } catch {
    await supabaseStorage.storage.from(BUCKET).remove([namaFile]);

    return {
      ok: false as const,
      error: "Foto berhasil diunggah, tetapi gagal disimpan ke database.",
    };
  }

  return {
    ok: true as const,
    data: { foto_url: data.publicUrl },
  };
}
