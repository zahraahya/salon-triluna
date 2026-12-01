import { signatureValid, terapkanStatusMidtrans } from '@/lib/midtrans';

export const dynamic = 'force-dynamic';

// Midtrans memanggil alamat ini setiap status pembayaran berubah.
export async function POST(request) {
  let notif;

  try {
    notif = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  // Tolak kiriman yang bukan dari Midtrans
  if (!signatureValid(notif)) {
    return Response.json({ ok: false, error: 'Signature tidak valid' }, { status: 403 });
  }

  try {
    const hasil = await terapkanStatusMidtrans(notif.order_id);
    if (!hasil.ok) console.error('Notifikasi Midtrans tidak diproses:', hasil.error);
  } catch (err) {
    console.error('Notifikasi Midtrans error:', err);
    // 500 supaya Midtrans mencoba mengirim ulang
    return Response.json({ ok: false }, { status: 500 });
  }

  return Response.json({ ok: true });
}