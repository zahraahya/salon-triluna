
'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  CheckCircle,
  X,
  Copy,
  ArrowRight,
  CalendarDays,
  Clock3,
  UserRound,
  Scissors,
} from 'lucide-react';
import { pilihMetodePembayaran } from '@/app/actions/pembayaran';
import { REKENING } from '@/data/pengaturan';

export default function PaymentModal({
  isOpen,
  onClose,
  bookingData,
  onPaymentSuccess,
}) {
  const [selectedMethod, setSelectedMethod] = useState('transfer');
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
    setSelectedMethod('transfer');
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
      setError('Tidak dapat menyalin otomatis. Silakan salin secara manual.');
    }
  };

  const handlePay = async () => {
    setIsProcessing(true);
    setError('');

    try {
      const hasil = await pilihMetodePembayaran({
        reservasi_id: bookingData.reservasiId,
        metode: 'transfer',
      });

      if (!hasil?.ok) {
        setError(hasil?.error || 'Metode pembayaran gagal disimpan.');
        return;
      }

      setSavedMethod('transfer');
      onPaymentSuccess?.('transfer');
    } catch (err) {
      console.error('Gagal menyimpan metode pembayaran:', err);
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#241817]/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e9ded4] bg-[#fffdf9] p-6 shadow-2xl sm:p-8">

        <button
          onClick={tutup}
          aria-label="Tutup"
          className="absolute right-5 top-5 rounded-full p-2 text-[#a18b7e] transition hover:bg-[#f3ebe4] hover:text-[#542e32]"
        >
          <X size={19} />
        </button>

        {!isDone ? (
          <>
            <div className="mb-6 pr-8">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a16b61]">
                Salon Triluna
              </p>

              <h3 className="font-serif text-2xl text-[#542e32]">
                Metode Pembayaran
              </h3>

              <p className="mt-2 text-xs leading-5 text-[#88766d]">
                Selesaikan pembayaran reservasi melalui transfer bank.
                Admin salon akan mengonfirmasi pembayaranmu.
              </p>
            </div>

            {/* Ringkasan Reservasi */}
            <div className="mb-6 rounded-xl border border-[#e9ded4] bg-[#faf6f0] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#e5d9ce] pb-3">
                <span className="text-xs text-[#88766d]">
                  Kode Reservasi
                </span>

                <span className="rounded-md bg-[#f0e6df] px-3 py-1.5 text-xs font-bold tracking-wider text-[#75474a]">
                  {bookingData.reservasiId?.slice(0, 8) || '-'}
                </span>
              </div>

              <div className="py-4">
                <div className="mb-3 flex items-center gap-2">
                  <Scissors size={15} className="text-[#8b4b50]" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#59443d]">
                    Layanan yang dipilih
                  </p>
                </div>

                <div className="space-y-3">
                  {daftarLayanan.map((layanan, index) => (
                    <div
                      key={layanan.id || index}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <span className="text-[#88766d]">
                        {index + 1}. {layanan.nama}
                      </span>

                      <span className="shrink-0 font-medium text-[#49332e]">
                        {formatRupiah(layanan.harga)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-[#e5d9ce] py-4">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex items-center gap-2 text-[#88766d]">
                    <UserRound size={14} />
                    Stylist
                  </span>
                  <span className="font-semibold text-[#49332e]">
                    {bookingData.staf?.nama || '-'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex items-center gap-2 text-[#88766d]">
                    <CalendarDays size={14} />
                    Tanggal
                  </span>
                  <span className="font-semibold text-[#49332e]">
                    {bookingData.tanggal || '-'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex items-center gap-2 text-[#88766d]">
                    <Clock3 size={14} />
                    Jam
                  </span>
                  <span className="font-semibold text-[#49332e]">
                    {bookingData.jamMulai || '-'} WIB
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#d9c7bb] pt-4">
                <div>
                  <p className="text-xs font-semibold text-[#59443d]">
                    Total Pembayaran
                  </p>
                  <p className="mt-1 text-[10px] text-[#a18b7e]">
                    Pembayaran penuh
                  </p>
                </div>

                <span className="font-serif text-xl font-bold text-[#8b4b50]">
                  {formatRupiah(total)}
                </span>
              </div>
            </div>

            {/* Metode Pembayaran */}
            <div className="mb-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#59443d]">
                Metode Pembayaran
              </p>

              <div className="flex items-center gap-4 rounded-xl border border-[#8b4b50] bg-[#f7efeb] p-4 ring-1 ring-[#8b4b50]/20">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eadbd4] text-[#75474a]">
                  <CreditCard size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#542e32]">
                    Transfer Bank
                  </p>
                  <p className="mt-1 text-[11px] text-[#88766d]">
                    Transfer ke rekening resmi Salon Triluna
                  </p>
                </div>

                <CheckCircle size={19} className="shrink-0 text-[#8b4b50]" />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-[#e7c9c5] bg-[#fbefed] p-3 text-xs text-[#984e4b]"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handlePay}
              disabled={isProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#542e32] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#704247] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isProcessing ? (
                'Memproses...'
              ) : (
                <>
                  Lanjutkan
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <p className="mt-4 text-center text-[10px] leading-5 text-[#a18b7e]">
              Pastikan detail reservasi sudah benar sebelum melanjutkan.
            </p>
          </>
        ) : (
          <div className="py-3">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#edf1e9] text-[#647b58]">
                <CheckCircle size={34} strokeWidth={1.5} />
              </div>

              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a16b61]">
                Salon Triluna
              </p>

              <h4 className="font-serif text-2xl text-[#542e32]">
                Metode Tersimpan
              </h4>

              <p className="mt-2 text-xs leading-5 text-[#88766d]">
                Silakan lakukan pembayaran sesuai informasi rekening berikut.
              </p>
            </div>

            <div className="mb-5 rounded-xl border border-[#e9ded4] bg-[#faf6f0] p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#59443d]">
                Informasi Rekening
              </p>

              <div className="space-y-4">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-[#88766d]">Bank</span>
                  <span className="font-semibold text-[#49332e]">
                    {REKENING.bank}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#88766d]">No. Rekening</span>

                  <div className="flex items-center gap-2">
                    <span className="font-bold tracking-wide text-[#49332e]">
                      {REKENING.nomor}
                    </span>

                    <button
                      type="button"
                      onClick={() => salin(REKENING.nomor, 'nomor')}
                      aria-label="Salin nomor rekening"
                      className="rounded-lg border border-[#dfd1c6] bg-white p-2 text-[#8b4b50] transition hover:bg-[#f3ebe4]"
                    >
                      {tersalin === 'nomor' ? (
                        <CheckCircle size={15} />
                      ) : (
                        <Copy size={15} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-[#88766d]">Atas Nama</span>
                  <span className="text-right font-semibold text-[#49332e]">
                    {REKENING.atasNama}
                  </span>
                </div>
              </div>

              <div className="mt-5 border-t border-[#e5d9ce] pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#59443d]">
                      Total Transfer
                    </p>
                    <p className="mt-1 text-[10px] text-[#a18b7e]">
                      Sesuai total reservasi
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg font-bold text-[#8b4b50]">
                      {formatRupiah(total)}
                    </span>

                    <button
                      type="button"
                      onClick={() => salin(String(total), 'nominal')}
                      aria-label="Salin nominal pembayaran"
                      className="rounded-lg border border-[#dfd1c6] bg-white p-2 text-[#8b4b50] transition hover:bg-[#f3ebe4]"
                    >
                      {tersalin === 'nominal' ? (
                        <CheckCircle size={15} />
                      ) : (
                        <Copy size={15} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-5 rounded-xl border border-[#eadfc9] bg-[#faf5e9] p-4">
              <p className="text-xs font-semibold text-[#795f38]">
                Informasi Pembayaran
              </p>

              <p className="mt-2 text-xs leading-5 text-[#8b7654]">
                Setelah melakukan transfer, admin akan memeriksa pembayaranmu.
                Status pembayaran akan berubah menjadi Lunas setelah admin
                mengonfirmasinya.
              </p>
            </div>

            <p className="mb-5 text-center text-[10px] leading-5 text-[#a18b7e]">
              Catatan: rekening di atas hanya contoh untuk demo aplikasi.
            </p>

            <button
              type="button"
              onClick={tutup}
              className="w-full rounded-full bg-[#542e32] py-3.5 text-sm font-semibold text-white transition hover:bg-[#704247]"
            >
              Selesai
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
