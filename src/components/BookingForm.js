
'use client';

import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';
import PaymentModal from './PaymentModal';
import { buatReservasi } from '@/app/actions/reservasi';

export default function BookingForm({ selectedLayanan, selectedStaf }) {
  const [tanggal, setTanggal] = useState('');
  const [jamMulai, setJamMulai] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reservasiId, setReservasiId] = useState('');

  const timeSlots = [
    '09:00',
    '10:00',
    '11:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
  ];

  const layananId = selectedLayanan?.id ?? selectedLayanan?.layanan_id;
  const stafId = selectedStaf?.id ?? selectedStaf?.staf_id;

  const formatRupiah = (angka) =>
    Number(angka || 0).toLocaleString('id-ID');

  const calculateJamSelesai = (timeStr, durationMinutes) => {
    if (!timeStr || !durationMinutes) return '';

    const [hours, minutes] = timeStr.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + Number(durationMinutes);

    const jam = Math.floor(totalMinutes / 60) % 24;
    const menit = totalMinutes % 60;

    return `${String(jam).padStart(2, '0')}:${String(menit).padStart(2, '0')}`;
  };

  const jamSelesai = calculateJamSelesai(
    jamMulai,
    selectedLayanan?.durasi_menit
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedLayanan || !selectedStaf || !tanggal || !jamMulai) {
      setError('Lengkapi layanan, staf, tanggal, dan jam reservasi.');
      return;
    }

    const polaUUID =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!polaUUID.test(String(layananId || ''))) {
      setError(
        'ID layanan tidak valid. Pilih layanan yang datanya berasal dari database.'
      );
      return;
    }

    if (!polaUUID.test(String(stafId || ''))) {
      setError(
        'ID staf tidak valid. Pilih staf yang datanya berasal dari database.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const hasil = await buatReservasi({
        layanan_id: layananId,
        staf_id: stafId,
        tanggal,
        jam_mulai: jamMulai,
      });

      if (!hasil?.ok) {
        const detail = hasil?.fieldErrors
          ? Object.entries(hasil.fieldErrors)
              .filter(([, pesan]) => Array.isArray(pesan) && pesan.length)
              .map(([kolom, pesan]) => `${kolom}: ${pesan.join(', ')}`)
              .join(' | ')
          : '';

        setError(
          detail
            ? `${hasil.error}: ${detail}`
            : hasil?.error || 'Reservasi gagal dibuat.'
        );
        return;
      }

      setReservasiId(hasil.data.id);
      setIsModalOpen(true);
    } catch (err) {
      console.error('Gagal membuat reservasi:', err);
      setError('Terjadi kesalahan saat membuat reservasi. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentSuccess = () => {
    setIsPaid(true);
  };

  if (isPaid) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center">
        <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />

        <h3 className="text-2xl font-bold text-gray-800">
          Reservasi Berhasil Dibuat!
        </h3>

        <p className="text-sm text-gray-500 mt-3">
          Reservasi <strong>{selectedLayanan?.nama}</strong> bersama{' '}
          <strong>{selectedStaf?.nama}</strong> pada {tanggal}, pukul{' '}
          {jamMulai} WIB telah tersimpan.
        </p>

        <p className="text-xs text-gray-500 mt-2">
          Nomor reservasi: {reservasiId}
        </p>

        <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3 mt-4">
          Status reservasi mengikuti status yang tercatat di database.
          Silakan periksa dashboard untuk melihat status terbaru.
        </p>

        <button
          type="button"
          onClick={() => {
            setIsPaid(false);
            setTanggal('');
            setJamMulai('');
            setReservasiId('');
            setError('');
          }}
          className="mt-6 bg-pink-500 hover:bg-pink-600 text-white px-6 py-2 rounded-lg text-sm font-medium transition"
        >
          Buat Reservasi Lain
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <h3 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b border-gray-100">
          Jadwal & Konfirmasi Reservasi
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-pink-50/50 p-4 rounded-xl border border-pink-100">
            <div>
              <span className="block text-xs text-gray-500 font-medium">
                Layanan
              </span>
              <span className="font-semibold text-gray-800">
                {selectedLayanan?.nama || 'Belum dipilih'}
              </span>

              {selectedLayanan && (
                <p className="text-xs text-pink-600 font-bold mt-1">
                  Rp {formatRupiah(selectedLayanan.harga)} (
                  {selectedLayanan.durasi_menit} menit)
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs text-gray-500 font-medium">
                Staf / Stylist
              </span>
              <span className="font-semibold text-gray-800">
                {selectedStaf?.nama || 'Belum dipilih'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <CalendarIcon className="w-4 h-4 inline mr-2 text-pink-500" />
              Pilih Tanggal
            </label>

            <input
              type="date"
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setError('');
              }}
              min={new Date().toLocaleDateString('en-CA', {
                timeZone: 'Asia/Jakarta',
              })}
              required
              className="w-full p-2.5 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Clock className="w-4 h-4 inline mr-2 text-pink-500" />
              Pilih Jam Kedatangan
            </label>

            <div className="grid grid-cols-4 gap-2">
              {timeSlots.map((jam) => (
                <button
                  type="button"
                  key={jam}
                  onClick={() => {
                    setJamMulai(jam);
                    setError('');
                  }}
                  className={`py-2 text-sm font-medium rounded-lg border transition ${
                    jamMulai === jam
                      ? 'bg-pink-500 text-white border-pink-500 shadow-sm'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-pink-300'
                  }`}
                >
                  {jam}
                </button>
              ))}
            </div>

            {jamMulai && (
              <p className="text-xs text-gray-500 mt-2">
                Estimasi selesai:{' '}
                <strong className="text-gray-700">
                  {jamSelesai} WIB
                </strong>
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={
              isSubmitting ||
              !selectedLayanan ||
              !selectedStaf ||
              !tanggal ||
              !jamMulai
            }
            className={`w-full py-3 rounded-xl font-semibold transition text-sm flex items-center justify-center gap-2 ${
              !isSubmitting &&
              selectedLayanan &&
              selectedStaf &&
              tanggal &&
              jamMulai
                ? 'bg-pink-500 hover:bg-pink-600 text-white shadow-md'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="w-4 h-4 animate-spin" />
                Menyimpan Reservasi...
              </>
            ) : (
              'Lanjut ke Pembayaran'
            )}
          </button>
        </form>
      </div>

      <PaymentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        bookingData={{
          layanan: selectedLayanan,
          staf: selectedStaf,
          tanggal,
          jamMulai,
          reservasiId,
        }}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </>
  );
}
