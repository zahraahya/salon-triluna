
'use client';

import React, { useState } from 'react';
import { CreditCard, Banknote, Wallet, CheckCircle, X } from 'lucide-react';
import {
  pilihMetodePembayaran,
  buatPembayaranMidtrans,
  sinkronPembayaran,
} from '@/app/actions/pembayaran';
import { REKENING } from '@/data/pengaturan';

const paymentMethods = [
  { id: 'midtrans', nama: 'Bayar Online (QRIS, Virtual Account, E-Wallet)', icon: Wallet },
  { id: 'transfer', nama: 'Transfer Manual ke Rekening', icon: CreditCard },
  { id: 'tunai', nama: 'Bayar di Salon (Tunai)', icon: Banknote },
];

<<<<<<< HEAD
// Memuat skrip popup Midtrans sekali saja
function muatSnap(clientKey) {
  return new Promise((resolve, reject) => {
    if (window.snap) return resolve();

    const lama = document.getElementById('midtrans-snap');
    if (lama) {
      lama.addEventListener('load', () => resolve());
      return;
    }

    const skrip = document.createElement('script');
    skrip.id = 'midtrans-snap';
    skrip.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    skrip.setAttribute('data-client-key', clientKey);
    skrip.onload = () => resolve();
    skrip.onerror = () => reject(new Error('Gagal memuat Midtrans'));
    document.body.appendChild(skrip);
  });
}

export default function PaymentModal({ isOpen, onClose, bookingData, onPaymentSuccess }) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [savedMethod, setSavedMethod] = useState(''); // terisi setelah metode tersimpan
  const [statusBayar, setStatusBayar] = useState(''); // khusus Midtrans: 'lunas' atau 'menunggu'
=======
export default function PaymentModal({
  isOpen,
  onClose,
  bookingData,
  onPaymentSuccess,
}) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [savedMethod, setSavedMethod] = useState('');
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [tersalin, setTersalin] = useState('');

  if (!isOpen || !bookingData) return null;

  const total = Number(bookingData.totalBiaya ?? 0);

  const daftarLayanan = bookingData.layananList?.length
    ? bookingData.layananList
    : bookingData.layanan
      ? [bookingData.layanan]
      : [];

  const isDone = savedMethod !== '';

  const formatRupiah = (angka) =>
    `Rp ${Number(angka || 0).toLocaleString('id-ID')}`;

  const tutup = () => {
    setSelectedMethod('');
    setSavedMethod('');
    setStatusBayar('');
    setError('');
    setTersalin('');
    onClose();
  };

  const salin = async (teks, penanda) => {
    try {
      await navigator.clipboard.writeText(teks);
      setTersalin(penanda);
      setTimeout(() => setTersalin(''), 1500);
    } catch {
      // Bisa disalin secara manual jika clipboard tidak tersedia.
    }
  };

  // Setelah popup Midtrans selesai, server memastikan statusnya ke Midtrans
  const selesaikanMidtrans = async (orderId) => {
    try {
      const hasil = await sinkronPembayaran({ order_id: orderId });

      if (!hasil?.ok) {
        setError(hasil?.error || 'Status pembayaran gagal diperiksa.');
        return;
      }

      setStatusBayar(hasil.data.status === 'lunas' ? 'lunas' : 'menunggu');
      setSavedMethod('midtrans');
      onPaymentSuccess?.('midtrans');
    } catch (err) {
      console.error('Gagal memeriksa status pembayaran:', err);
      setError('Status pembayaran gagal diperiksa.');
    } finally {
      setIsProcessing(false);
    }
  };

  const bayarMidtrans = async () => {
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;

    if (!clientKey) {
      setError('Pembayaran online belum dikonfigurasi.');
      return;
    }

    const buat = await buatPembayaranMidtrans({ reservasi_id: bookingData.reservasiId });

    if (!buat?.ok) {
      setError(buat?.error || 'Pembayaran online gagal dimulai.');
      return;
    }

    await muatSnap(clientKey);

    window.snap.pay(buat.data.token, {
      onSuccess: () => selesaikanMidtrans(buat.data.order_id),
      onPending: () => selesaikanMidtrans(buat.data.order_id),
      onError: () => {
        setError('Pembayaran gagal. Silakan coba lagi.');
        setIsProcessing(false);
      },
      onClose: () => {
        // Popup ditutup tanpa menyelesaikan pembayaran
        setIsProcessing(false);
      },
    });
  };

  const handlePay = async () => {
    if (!selectedMethod) {
      setError('Silakan pilih metode pembayaran.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      if (selectedMethod === 'midtrans') {
        await bayarMidtrans();
        return; // isProcessing dimatikan oleh callback popup
      }

      const hasil = await pilihMetodePembayaran({
        reservasi_id: bookingData.reservasiId,
        metode: selectedMethod,
      });

      if (!hasil?.ok) {
        setError(hasil?.error || 'Metode pembayaran gagal disimpan.');
        setIsProcessing(false);
        return;
      }

      setSavedMethod(selectedMethod);
      onPaymentSuccess?.(selectedMethod);
      setIsProcessing(false);
    } catch (err) {
      console.error('Gagal memproses pembayaran:', err);
      setError('Terjadi kesalahan. Silakan coba lagi.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <button
          onClick={tutup}
          aria-label="Tutup"
          className="absolute right-4 top-4 text-gray-400 transition hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>

        {!isDone ? (
          <>
<<<<<<< HEAD
            <h3 className="text-xl font-bold text-gray-800 mb-1">Metode Pembayaran</h3>
            <p className="text-xs text-gray-500 mb-4">
              Pilih cara bayar yang paling nyaman untukmu.
=======
            <h3 className="mb-1 text-xl font-bold text-gray-800">
              Metode Pembayaran
            </h3>

            <p className="mb-4 text-xs text-gray-500">
              Pilih cara pembayaran. Admin salon akan mengonfirmasi pembayaranmu.
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
            </p>

            <div className="mb-6 space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-gray-600">Kode Reservasi</span>
                <span className="font-semibold text-gray-800">
                  {bookingData.reservasiId?.slice(0, 8) || '-'}
                </span>
              </div>

              <div className="border-t border-gray-200 pt-3">
                <p className="mb-2 text-sm font-semibold text-gray-700">
                  Layanan yang dipilih:
                </p>

                <div className="space-y-2">
                  {daftarLayanan.map((layanan, index) => (
                    <div
                      key={layanan.id || index}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <span className="text-gray-600">
                        {index + 1}. {layanan.nama}
                      </span>
                      <span className="shrink-0 font-medium text-gray-800">
                        {formatRupiah(layanan.harga)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between gap-3 border-t border-gray-200 pt-3 text-sm">
                <span className="text-gray-600">Stylist</span>
                <span className="font-semibold text-gray-800">
                  {bookingData.staf?.nama || '-'}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-gray-600">Tanggal</span>
                <span className="font-semibold text-gray-800">
                  {bookingData.tanggal || '-'}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-gray-600">Jam</span>
                <span className="font-semibold text-gray-800">
                  {bookingData.jamMulai || '-'} WIB
                </span>
              </div>

              <div className="flex justify-between gap-3 border-t border-gray-200 pt-3">
                <span className="text-sm font-bold text-gray-800">
                  Total Biaya
                </span>
                <span className="text-lg font-extrabold text-pink-600">
                  {formatRupiah(total)}
                </span>
              </div>
            </div>

            <div className="mb-4 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600">
                Pilih Metode Pembayaran
              </label>

              {paymentMethods.map((method) => {
                const IconComponent = method.icon;

                return (
                  <button
                    type="button"
                    key={method.id}
                    onClick={() => {
                      setSelectedMethod(method.id);
                      setError('');
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                      selectedMethod === method.id
                        ? 'border-pink-500 bg-pink-50/50 text-pink-700 ring-1 ring-pink-500'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <IconComponent
<<<<<<< HEAD
                      className={`w-5 h-5 shrink-0 ${selectedMethod === method.id ? 'text-pink-600' : 'text-gray-400'}`}
=======
                      className={`h-5 w-5 ${
                        selectedMethod === method.id
                          ? 'text-pink-600'
                          : 'text-gray-400'
                      }`}
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
                    />
                    <span className="text-sm font-medium">
                      {method.nama}
                    </span>
                  </button>
                );
              })}
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handlePay}
              disabled={isProcessing || !selectedMethod}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
                selectedMethod && !isProcessing
                  ? 'bg-pink-500 text-white shadow-md hover:bg-pink-600'
                  : 'cursor-not-allowed bg-gray-200 text-gray-400'
              }`}
            >
              {isProcessing ? 'Memproses...' : 'Lanjutkan'}
            </button>
          </>
        ) : (
          <div className="py-2">
<<<<<<< HEAD
            <div className="text-center mb-5">
              <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto mb-2" />
              <h4 className="text-xl font-bold text-gray-800">
                {savedMethod === 'midtrans' && statusBayar === 'lunas'
                  ? 'Pembayaran Berhasil'
                  : 'Metode Tersimpan'}
=======
            <div className="mb-5 text-center">
              <CheckCircle className="mx-auto mb-2 h-14 w-14 text-emerald-500" />
              <h4 className="text-xl font-bold text-gray-800">
                Metode Tersimpan
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
              </h4>
            </div>

            {savedMethod === 'midtrans' && (
              <p className="text-sm text-gray-600 mb-4 text-center">
                {statusBayar === 'lunas'
                  ? 'Pembayaranmu sudah diterima dan tercatat Lunas.'
                  : 'Pembayaranmu sedang diproses. Status akan berubah menjadi Lunas setelah Midtrans mengonfirmasinya.'}
              </p>
            )}

            {savedMethod === 'transfer' && (
              <>
                <p className="mb-3 text-sm text-gray-600">
                  Silakan transfer ke rekening berikut:
                </p>

                <div className="mb-4 space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Bank</span>
                    <span className="font-semibold text-gray-800">
                      {REKENING.bank}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-gray-500">No. Rekening</span>
                    <span className="flex items-center gap-2">
                      <span className="font-bold tracking-wide text-gray-800">
                        {REKENING.nomor}
                      </span>
                      <button
                        type="button"
                        onClick={() => salin(REKENING.nomor, 'nomor')}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-pink-600 transition hover:bg-pink-50"
                      >
                        {tersalin === 'nomor' ? 'Tersalin' : 'Salin'}
                      </button>
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Atas Nama</span>
                    <span className="font-semibold text-gray-800">
                      {REKENING.atasNama}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-3 text-sm">
                    <span className="text-gray-500">Nominal</span>
                    <span className="flex items-center gap-2">
                      <span className="font-extrabold text-pink-600">
                        {formatRupiah(total)}
                      </span>
                      <button
                        type="button"
                        onClick={() => salin(String(total), 'nominal')}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-pink-600 transition hover:bg-pink-50"
                      >
                        {tersalin === 'nominal' ? 'Tersalin' : 'Salin'}
                      </button>
                    </span>
                  </div>
                </div>

<<<<<<< HEAD
                <p className="text-xs text-gray-500 mb-3">
                  Setelah transfer, admin akan memeriksa pembayaranmu. Status berubah menjadi
                  Lunas setelah admin mengonfirmasinya.
=======
                <p className="mb-2 text-xs text-gray-500">
                  Setelah transfer, admin akan memeriksa pembayaranmu. Status
                  berubah menjadi Lunas setelah admin mengonfirmasinya.
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
                </p>

                <p className="mb-4 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700">
                  Catatan: rekening di atas hanya contoh untuk demo aplikasi.
                </p>
              </>
<<<<<<< HEAD
            )}

            {savedMethod === 'tunai' && (
              <p className="text-sm text-gray-600 mb-4 text-center">
=======
            ) : (
              <p className="mb-4 text-center text-sm text-gray-600">
>>>>>>> 25852da5c04a86c8f3310b076df691e239e81d2b
                Kamu bisa membayar langsung di salon saat datang sesuai jadwal.
              </p>
            )}

            <button
              type="button"
              onClick={tutup}
              className="w-full rounded-xl bg-pink-500 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-pink-600"
            >
              Selesai
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
