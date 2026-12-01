
"use server";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { pindahStatus } from "@/lib/status";
import { reservasiSchema, type ActionResult } from "@/lib/zod";
import {
  formatJam,
  hariDariTanggal,
  menitKeTime,
  parseJam,
  sekarangWIB,
  tanggalKeDate,
  timeKeMenit,
} from "@/lib/waktu";

const STATUS_AWAL = "menunggu";
const STATUS_BATAL = "dibatalkan";
const LANGKAH_SLOT_MENIT = 30;

type LayananBooking = {
  id: string;
  harga: number;
  durasi_menit: number;
  aktif: boolean;
};

function normalisasiIds(ids: string | string[]) {
  return [...new Set((Array.isArray(ids) ? ids : [ids]).filter(Boolean))];
}

/**
 * Mengambil layanan aktif dari database.
 * Harga dan durasi selalu diambil dari database.
 */
async function ambilLayananAktif(
  ids: string[]
): Promise<LayananBooking[]> {
  return prisma.layanan.findMany({
    where: {
      id: { in: ids },
      aktif: true,
    },
    select: {
      id: true,
      harga: true,
      durasi_menit: true,
      aktif: true,
    },
  });
}

/** Memastikan staf melayani seluruh layanan yang dipilih. */
async function stafBisaMelayani(
  stafId: string,
  layananIds: string[]
) {
  if (layananIds.length === 0) return false;

  const jumlahCocok = await prisma.staf_layanan.count({
    where: {
      staf_id: stafId,
      layanan_id: { in: layananIds },
    },
  });

  return jumlahCocok === layananIds.length;
}

/** Memeriksa jam kerja dan bentrok jadwal reservasi. */
async function periksaJadwal(
  stafId: string,
  tanggal: string,
  mulai: number,
  durasiTotal: number
): Promise<string | null> {
  const selesai = mulai + durasiTotal;
  const now = sekarangWIB();

  if (tanggal < now.tanggal) {
    return "Tanggal sudah lewat";
  }

  if (tanggal === now.tanggal && mulai <= now.menit) {
    return "Jam sudah lewat";
  }

  const jadwal = await prisma.jam_kerja_staf.findUnique({
    where: {
      staf_id_hari: {
        staf_id: stafId,
        hari: hariDariTanggal(tanggal),
      },
    },
  });

  if (!jadwal) {
    return "Staf tidak bekerja di hari tersebut";
  }

  const jamBuka = timeKeMenit(jadwal.jam_mulai);
  const jamTutup = timeKeMenit(jadwal.jam_selesai);

  if (mulai < jamBuka || selesai > jamTutup) {
    return `Di luar jam kerja staf (${formatJam(jamBuka)}-${formatJam(jamTutup)})`;
  }

  const bentrok = await prisma.reservasi.findFirst({
    where: {
      staf_id: stafId,
      tanggal: tanggalKeDate(tanggal),
      status: { not: STATUS_BATAL },
      jam_mulai: { lt: menitKeTime(selesai) },
      jam_selesai: { gt: menitKeTime(mulai) },
    },
    select: { id: true },
  });

  if (bentrok) {
    return "Jadwal bentrok dengan reservasi lain, pilih jam lain";
  }

  return null;
}

/** Membuat reservasi dengan satu atau beberapa layanan. */
export async function buatReservasi(input: unknown) {
  const session = await getSession();

  if (!session) {
    return { ok: false, error: "Silakan login dulu" } as const;
  }

  if (session.jenisAkun !== "pelanggan") {
    return {
      ok: false,
      error: "Hanya pelanggan yang bisa membuat reservasi",
    } as const;
  }

  const parsed = reservasiSchema.safeParse(input);

  if (!parsed.success) {
    console.error(
      "[RESERVASI] Validasi input gagal:",
      parsed.error.flatten()
    );

    return {
      ok: false,
      error: "Data tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    } as const;
  }

  const { layanan_ids, staf_id, tanggal, jam_mulai } = parsed.data;
  const layananIds = normalisasiIds(layanan_ids);

  if (layananIds.length === 0) {
    return {
      ok: false,
      error: "Pilih minimal satu layanan.",
    } as const;
  }

  try {
    const layanan = await ambilLayananAktif(layananIds);

    if (
      layanan.length !== layananIds.length ||
      layanan.some(
        (item) => item.durasi_menit <= 0 || item.harga < 0
      )
    ) {
      return {
        ok: false as const,
        error: "Ada layanan yang tidak tersedia atau datanya tidak valid.",
      };
    }

    const bisaMelayani = await stafBisaMelayani(staf_id, layananIds);

    if (!bisaMelayani) {
      return {
        ok: false as const,
        error: "Staf yang dipilih tidak melayani semua layanan tersebut.",
      };
    }

    const totalBiaya = layanan.reduce(
      (total, item) => total + item.harga,
      0
    );

    const totalDurasi = layanan.reduce(
      (total, item) => total + item.durasi_menit,
      0
    );

    const mulai = parseJam(jam_mulai);

    const pesanJadwal = await periksaJadwal(
      staf_id,
      tanggal,
      mulai,
      totalDurasi
    );

    if (pesanJadwal) {
      return { ok: false as const, error: pesanJadwal };
    }

    const hasil = await prisma.$transaction(async (tx) => {
      const reservasi = await tx.reservasi.create({
        data: {
          pelanggan_id: session.userId,
          staf_id,
          // Pertahankan kolom layanan lama untuk kompatibilitas.
          layanan_id: layanan[0].id,
          tanggal: tanggalKeDate(tanggal),
          jam_mulai: menitKeTime(mulai),
          jam_selesai: menitKeTime(mulai + totalDurasi),
          status: STATUS_AWAL,
          total_biaya: totalBiaya,
        },
        select: {
          id: true,
          total_biaya: true,
        },
      });

      await tx.reservasi_layanan.createMany({
        data: layanan.map((item) => ({
          reservasi_id: reservasi.id,
          layanan_id: item.id,
          harga: item.harga,
          durasi_menit: item.durasi_menit,
        })),
      });

      return reservasi;
    });

    return {
      ok: true as const,
      data: {
        id: hasil.id,
        total_biaya: hasil.total_biaya,
        total_durasi: totalDurasi,
      },
    };
  } catch (e: unknown) {
    const error = e as {
      message?: string;
      code?: string;
      meta?: unknown;
      stack?: string;
      name?: string;
    };

    console.error("[RESERVASI] Gagal menyimpan reservasi", {
      name: error?.name,
      message: error?.message,
      code: error?.code,
      meta: error?.meta,
      stack: error?.stack,
    });

    const detail = [
      error?.message ?? "",
      error?.code ?? "",
      JSON.stringify(error?.meta ?? {}),
    ].join(" ");

    if (
      detail.includes("reservasi_tanpa_bentrok") ||
      detail.includes("23P01")
    ) {
      return {
        ok: false as const,
        error: "Jadwal baru saja diambil orang lain, pilih jam lain.",
      };
    }

    return {
      ok: false as const,
      error: "Gagal membuat reservasi. Silakan coba lagi.",
    };
  }
}

/** Menghasilkan slot tersedia berdasarkan total durasi semua layanan. */
export async function slotTersedia(
  stafId: string,
  layananInput: string | string[],
  tanggal: string
) {
  const session = await getSession();

  if (!session || session.jenisAkun !== "pelanggan") {
    return [] as string[];
  }

  const cek = reservasiSchema
    .pick({ staf_id: true, tanggal: true })
    .safeParse({ staf_id: stafId, tanggal });

  if (!cek.success) {
    return [] as string[];
  }

  const layananIds = normalisasiIds(layananInput);
  const cekIds = reservasiSchema.shape.layanan_ids.safeParse(layananIds);

  if (!cekIds.success || layananIds.length === 0) {
    return [] as string[];
  }

  try {
    const layanan = await ambilLayananAktif(layananIds);

    if (
      layanan.length !== layananIds.length ||
      layanan.some((item) => item.durasi_menit <= 0)
    ) {
      return [] as string[];
    }

    const bisaMelayani = await stafBisaMelayani(stafId, layananIds);

    if (!bisaMelayani) {
      return [] as string[];
    }

    const durasiTotal = layanan.reduce(
      (total, item) => total + item.durasi_menit,
      0
    );

    const jadwal = await prisma.jam_kerja_staf.findUnique({
      where: {
        staf_id_hari: {
          staf_id: stafId,
          hari: hariDariTanggal(tanggal),
        },
      },
    });

    if (!jadwal) {
      return [] as string[];
    }

    const terisi = await prisma.reservasi.findMany({
      where: {
        staf_id: stafId,
        tanggal: tanggalKeDate(tanggal),
        status: { not: STATUS_BATAL },
      },
      select: {
        jam_mulai: true,
        jam_selesai: true,
      },
    });

    const now = sekarangWIB();
    const buka = timeKeMenit(jadwal.jam_mulai);
    const tutup = timeKeMenit(jadwal.jam_selesai);
    const hasil: string[] = [];

    if (tanggal < now.tanggal) {
      return hasil;
    }

    for (
      let menit = buka;
      menit + durasiTotal <= tutup;
      menit += LANGKAH_SLOT_MENIT
    ) {
      if (tanggal === now.tanggal && menit <= now.menit) {
        continue;
      }

      const selesai = menit + durasiTotal;

      const bentrok = terisi.some((reservasi) => {
        const mulaiTerisi = timeKeMenit(reservasi.jam_mulai);
        const selesaiTerisi = timeKeMenit(reservasi.jam_selesai);

        return mulaiTerisi < selesai && selesaiTerisi > menit;
      });

      if (!bentrok) {
        hasil.push(formatJam(menit));
      }
    }

    return hasil;
  } catch (e) {
    console.error("[RESERVASI] Gagal memeriksa slot:", e);
    return [] as string[];
  }
}

/** Mengambil riwayat reservasi beserta seluruh layanan yang dipesan. */
export async function reservasiSaya() {
  const session = await getSession();

  if (!session || session.jenisAkun !== "pelanggan") {
    return [];
  }

  const list = await prisma.reservasi.findMany({
    where: {
      pelanggan_id: session.userId,
    },
    include: {
      layanan: {
        select: {
          id: true,
          nama: true,
          harga: true,
          durasi_menit: true,
        },
      },
      reservasi_layanan: {
        include: {
          layanan: {
            select: {
              id: true,
              nama: true,
              harga: true,
              durasi_menit: true,
            },
          },
        },
      },
      staf: {
        select: {
          nama: true,
        },
      },
    },
    orderBy: [
      { tanggal: "desc" },
      { jam_mulai: "desc" },
    ],
  });

  return list.map((r) => {
    const layananList =
      r.reservasi_layanan.length > 0
        ? r.reservasi_layanan.map((item) => ({
            id: item.layanan.id,
            nama: item.layanan.nama,
            harga: item.harga,
            durasi_menit: item.durasi_menit,
          }))
        : [
            {
              id: r.layanan.id,
              nama: r.layanan.nama,
              harga: r.layanan.harga,
              durasi_menit: r.layanan.durasi_menit,
            },
          ];

    return {
      id: r.id,
      layanan: layananList.map((item) => item.nama).join(", "),
      layananList,
      staf: r.staf.nama,
      tanggal: r.tanggal.toISOString().slice(0, 10),
      jam_mulai: formatJam(timeKeMenit(r.jam_mulai)),
      jam_selesai: formatJam(timeKeMenit(r.jam_selesai)),
      status: r.status,
      total_biaya: r.total_biaya,
    };
  });
}

export async function batalkanReservasi(
  id: string
): Promise<ActionResult<null>> {
  const session = await getSession();

  if (!session || session.jenisAkun !== "pelanggan") {
    return {
      ok: false,
      error: "Silakan login sebagai pelanggan",
    };
  }

  return pindahStatus(id, STATUS_BATAL, {
    pelangganId: session.userId,
  });
}
