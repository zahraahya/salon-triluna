
'use client';

import React, { useState } from 'react';
import { CreditCard, Banknote, CheckCircle, X } from 'lucide-react';
import { pilihMetodePembayaran } from '@/app/actions/pembayaran';
import { REKENING } from '@/data/pengaturan';

const paymentMethods = [
  { id: 'transfer', nama: 'Transfer Bank', icon: CreditCard },
  { id: 'tunai', nama: 'Bayar di Salon (Tunai)', icon: Banknote },
];

export default function PaymentModal({
  isOpen,
  onClose,
  bookingData,
  onPaymentSuccess,
}) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [savedMethod, setSavedMethod] = useState('');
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

  const handlePay = async () => {
    if (!selectedMethod) {
      setError('Silakan pilih metode pembayaran.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const hasil = await pilihMetodePembayaran({
        reservasi_id: bookingData.reservasiId,
        metode: selectedMethod,
      });

      if (!hasil?.ok) {
        setError(hasil?.error || 'Metode pembayaran gagal disimpan.');
        return;
      }

      setSavedMethod(selectedMethod);
      onPaymentSuccess?.(selectedMethod);
    } catch (err) {
      console.error('Gagal menyimpan metode pembayaran:', err);
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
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
            <h3 className="mb-1 text-xl font-bold text-gray-800">
              Metode Pembayaran
            </h3>

            <p className="mb-4 text-xs text-gray-500">
              Pilih cara pembayaran. Admin salon akan mengonfirmasi pembayaranmu.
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
                      className={`h-5 w-5 ${
                        selectedMethod === method.id
                          ? 'text-pink-600'
                          : 'text-gray-400'
                      }`}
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
              {isProcessing ? 'Menyimpan...' : 'Lanjutkan'}
            </button>
          </>
        ) : (
          <div className="py-2">
            <div className="mb-5 text-center">
              <CheckCircle className="mx-auto mb-2 h-14 w-14 text-emerald-500" />
              <h4 className="text-xl font-bold text-gray-800">
                Metode Tersimpan
              </h4>
            </div>

            {savedMethod === 'transfer' ? (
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

                <p className="mb-2 text-xs text-gray-500">
                  Setelah transfer, admin akan memeriksa pembayaranmu. Status
                  berubah menjadi Lunas setelah admin mengonfirmasinya.
                </p>

                <p className="mb-4 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-700">
                  Catatan: rekening di atas hanya contoh untuk demo aplikasi.
                </p>
              </>
            ) : (
              <p className="mb-4 text-center text-sm text-gray-600">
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
