import { createHash } from "node:crypto";
import { prisma } from "./db";

const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY ?? "";

// Sandbox = lingkungan uji coba (uang palsu). Untuk produksi alamat ini diganti.
const SNAP_URL = "https://app.sandbox.midtrans.com/snap/v1/transactions";
const API_URL = "https://api.sandbox.midtrans.com/v2";

export function midtransSiap() {
  return SERVER_KEY !== "";
}

function headerAuth() {
  // Basic Auth: Server Key sebagai username, password dikosongkan
  const kunci = Buffer.from(`${SERVER_KEY}:`).toString("base64");
  return {
    Authorization: `Basic ${kunci}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

/* ---------- order_id ---------- */

// order_id = id pembayaran (36 karakter) + "_" + penanda waktu.
// Penanda waktu perlu karena Midtrans menolak order_id yang dipakai ulang.
export function buatOrderId(pembayaranId: string) {
  return `${pembayaranId}_${Date.now().toString(36)}`;
}

const FORMAT_ORDER_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_[0-9a-z]{1,12}$/i;

export function orderIdValid(orderId: string) {
  return FORMAT_ORDER_ID.test(orderId);
}

export function pembayaranIdDariOrderId(orderId: string) {
  return orderId.slice(0, 36);
}

/* ---------- minta token pembayaran ---------- */

export async function buatSnapToken(p: {
  orderId: string;
  jumlah: number;
  namaItem: string;
  pelanggan: { nama: string; email: string; noHp?: string | null };
}) {
  const res = await fetch(SNAP_URL, {
    method: "POST",
    headers: headerAuth(),
    body: JSON.stringify({
      transaction_details: { order_id: p.orderId, gross_amount: p.jumlah },
      item_details: [
        { id: "layanan", price: p.jumlah, quantity: 1, name: p.namaItem.slice(0, 50) },
      ],
      customer_details: {
        first_name: p.pelanggan.nama.slice(0, 50),
        email: p.pelanggan.email,
        phone: p.pelanggan.noHp ?? undefined,
      },
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.token) {
    console.error("Midtrans Snap gagal:", res.status, data);
    return null;
  }
  return data.token as string;
}

/* ---------- tanya status ke Midtrans ---------- */

type StatusMidtrans = {
  status_code?: string;
  transaction_status?: string;
  fraud_status?: string;
  gross_amount?: string;
};

async function ambilStatusMidtrans(orderId: string): Promise<StatusMidtrans | null> {
  const res = await fetch(`${API_URL}/${encodeURIComponent(orderId)}/status`, {
    headers: headerAuth(),
    cache: "no-store",
  });
  return (await res.json().catch(() => null)) as StatusMidtrans | null;
}

/* ---------- keaslian notifikasi ---------- */

// Tanda tangan = SHA512(order_id + status_code + gross_amount + ServerKey)
export function signatureValid(n: {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
}) {
  if (!SERVER_KEY || !n.order_id || !n.status_code || !n.gross_amount || !n.signature_key) {
    return false;
  }
  const hash = createHash("sha512")
    .update(`${n.order_id}${n.status_code}${n.gross_amount}${SERVER_KEY}`)
    .digest("hex");
  return hash === n.signature_key;
}

/* ---------- terapkan status ke database ---------- */

// Dipakai oleh webhook DAN oleh pengecekan setelah popup sukses.
// Sumber kebenarannya selalu Midtrans, bukan kiriman browser.
export async function terapkanStatusMidtrans(
  orderId: string
): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  if (!orderIdValid(orderId)) return { ok: false, error: "Order tidak valid" };

  const pembayaranId = pembayaranIdDariOrderId(orderId);
  const pembayaran = await prisma.pembayaran.findUnique({
    where: { id: pembayaranId },
    select: { jumlah: true, status: true },
  });
  if (!pembayaran) return { ok: false, error: "Pembayaran tidak ditemukan" };
  if (pembayaran.status === "lunas") return { ok: true, status: "lunas" };

  const s = await ambilStatusMidtrans(orderId);
  // 404 = Midtrans belum punya transaksi ini (popup ditutup sebelum memilih metode)
  if (!s || s.status_code === "404" || !s.transaction_status) {
    return { ok: true, status: "menunggu" };
  }

  const lunas =
    s.transaction_status === "settlement" ||
    (s.transaction_status === "capture" && s.fraud_status === "accept");

  // pending / expire / cancel / deny: tidak mengubah apa pun
  if (!lunas) return { ok: true, status: s.transaction_status };

  // Pastikan nominal yang dibayar sama dengan tagihan
  if (Math.round(Number(s.gross_amount)) !== pembayaran.jumlah) {
    return { ok: false, error: "Nominal pembayaran tidak cocok" };
  }

  // Syarat status "belum_bayar" membuat proses ini aman dijalankan berulang
  await prisma.pembayaran.updateMany({
    where: { id: pembayaranId, status: "belum_bayar" },
    data: { status: "lunas", metode: "transfer", dibayar_pada: new Date() },
  });

  return { ok: true, status: "lunas" };
}