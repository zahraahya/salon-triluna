'use client';

import React, { useState } from 'react';
import { CreditCard, Banknote, CheckCircle, X } from 'lucide-react';
import { pilihMetodePembayaran } from '@/app/actions/pembayaran';
import { REKENING } from '@/data/pengaturan';

// Metode sesuai database: hanya "tunai" dan "transfer"
const paymentMethods = [
  { id: 'transfer', nama: 'Transfer Bank', icon: CreditCard },
  { id: 'tunai', nama: 'Bayar di Salon (Tunai)', icon: Banknote },
];

export default function PaymentModal({ isOpen, onClose, bookingData, onPaymentSuccess }) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [savedMethod, setSavedMethod] = useState(''); // terisi setelah metode tersimpan di database
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [tersalin, setTersalin] = useState('');

  if (!isOpen || !bookingData) return null;

  const total = Number(bookingData.totalBiaya ?? bookingData.layanan?.harga ?? 0);
  const isDone = savedMethod !== '';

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
      // Kalau browser menolak, pelanggan masih bisa menyalin manual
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
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative max-h-[90vh] overflow-y-auto">
        {/* Tombol Close */}
        <button
          onClick={tutup}
          aria-label="Tutup"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {!isDone ? (
          <>
            <h3 className="text-xl font-bold text-gray-800 mb-1">Metode Pembayaran</h3>
            <p className="text-xs text-gray-500 mb-4">
              Pilih cara bayar. Admin salon akan mengonfirmasi pembayaranmu.
            </p>

            {/* Ringkasan Tagihan */}
            <div className="bg-gray-50 p-4 rounded-xl mb-6 space-y-2 border border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Layanan:</span>
                <span className="font-semibold text-gray-800">{bookingData.layanan?.nama}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Stylist:</span>
                <span className="font-semibold text-gray-800">{bookingData.staf?.nama}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Jadwal:</span>
                <span className="font-semibold text-gray-800">
                  {bookingData.tanggal} ({bookingData.jamMulai} WIB)
                </span>
              </div>
              <div className="pt-2 border-t border-gray-200 flex justify-between items-center">
                <span className="text-sm font-bold text-gray-800">Total Biaya:</span>
                <span className="text-lg font-extrabold text-pink-600">
                  Rp {total.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Pilihan Metode Pembayaran */}
            <div className="space-y-3 mb-4">
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider">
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
                    className={`w-full p-3.5 rounded-xl border flex items-center gap-3 text-left transition ${
                      selectedMethod === method.id
                        ? 'border-pink-500 bg-pink-50/50 text-pink-700 ring-1 ring-pink-500'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <IconComponent
                      className={`w-5 h-5 ${selectedMethod === method.id ? 'text-pink-600' : 'text-gray-400'}`}
                    />
                    <span className="text-sm font-medium">{method.nama}</span>
                  </button>
                );
              })}
            </div>

            {error && (
              <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handlePay}
              disabled={isProcessing || !selectedMethod}
              className={`w-full py-3 rounded-xl font-semibold transition text-sm flex items-center justify-center gap-2 ${
                selectedMethod && !isProcessing
                  ? 'bg-pink-500 hover:bg-pink-600 text-white shadow-md'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              {isProcessing ? 'Menyimpan...' : 'Lanjutkan'}
            </button>
          </>
        ) : (
          <div className="py-2">
            <div className="text-center mb-5">
              <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto mb-2" />
              <h4 className="text-xl font-bold text-gray-800">Metode Tersimpan</h4>
            </div>

            {savedMethod === 'transfer' ? (
              <>
                <p className="text-sm text-gray-600 mb-3">
                  Silakan transfer ke rekening berikut:
                </p>

                <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-3 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Bank</span>
                    <span className="font-semibold text-gray-800">{REKENING.bank}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm gap-3">
                    <span className="text-gray-500">No. Rekening</span>
                    <span className="flex items-center gap-2">
                      <span className="font-bold text-gray-800 tracking-wide">{REKENING.nomor}</span>
                      <button
                        type="button"
                        onClick={() => salin(REKENING.nomor, 'nomor')}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-pink-600 hover:bg-pink-50 transition"
                      >
                        {tersalin === 'nomor' ? 'Tersalin' : 'Salin'}
                      </button>
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Atas Nama</span>
                    <span className="font-semibold text-gray-800">{REKENING.atasNama}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm gap-3 pt-3 border-t border-gray-200">
                    <span className="text-gray-500">Nominal</span>
                    <span className="flex items-center gap-2">
                      <span className="font-extrabold text-pink-600">
                        Rp {total.toLocaleString('id-ID')}
                      </span>
                      <button
                        type="button"
                        onClick={() => salin(String(total), 'nominal')}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-pink-600 hover:bg-pink-50 transition"
                      >
                        {tersalin === 'nominal' ? 'Tersalin' : 'Salin'}
                      </button>
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-500 mb-2">
                  Setelah transfer, admin akan memeriksa pembayaranmu. Status berubah menjadi
                  Lunas setelah admin mengonfirmasinya.
                </p>

                <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2.5 mb-4">
                  Catatan: rekening di atas hanya contoh untuk demo aplikasi.
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-600 mb-4 text-center">
                Kamu bisa membayar langsung di salon saat datang sesuai jadwal.
              </p>
            )}

            <button
              type="button"
              onClick={tutup}
              className="w-full py-3 rounded-xl font-semibold transition text-sm bg-pink-500 hover:bg-pink-600 text-white shadow-md"
            >
              Selesai
            </button>
          </div>
        )}
      </div>
    </div>
  );
}