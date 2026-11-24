'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';
import PaymentModal from './PaymentModal';
import { buatReservasi, slotTersedia } from '@/app/actions/reservasi';
import { penggunaSaatIni } from '@/app/actions/auth';

const formatRupiah = (angka) => Number(angka || 0).toLocaleString('id-ID');

const hitungJamSelesai = (jam, durasi) => {
  if (!jam || !durasi) return '';
  const [h, m] = jam.split(':').map(Number);
  const total = h * 60 + m + Number(durasi);
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export default function BookingForm({ selectedLayanan, selectedStaf }) {
  const [user, setUser] = useState(undefined); // undefined = sedang dicek, null = belum login
  const [tanggal, setTanggal] = useState('');
  const [jamMulai, setJamMulai] = useState('');
  const [slots, setSlots] = useState([]);
  const [loadingSlot, setLoadingSlot] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasilReservasi, setHasilReservasi] = useState(null); // { id, total_biaya }
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [metodeTersimpan, setMetodeTersimpan] = useState('');

  const layananId = selectedLayanan?.id;
  const stafId = selectedStaf?.id;
  const jamSelesai = hitungJamSelesai(jamMulai, selectedLayanan?.durasi_menit);
  const bolehPesan = user && user.jenis_akun === 'pelanggan';

  // Cek siapa yang sedang login
  useEffect(() => {
    let aktif = true;
    penggunaSaatIni()
      .then((u) => {
        if (aktif) setUser(u ?? null);
      })
      .catch(() => {
        if (aktif) setUser(null);
      });
    return () => {
      aktif = false;
    };
  }, []);

  // Ambil jam kosong dari backend setiap layanan, staf, atau tanggal berubah
  useEffect(() => {
    let aktif = true;

    setJamMulai('');
    setSlots([]);

    if (!bolehPesan || !layananId || !stafId || !tanggal) return;

    setLoadingSlot(true);
    slotTersedia(stafId, layananId, tanggal)
      .then((hasil) => {
        if (aktif) setSlots(Array.isArray(hasil) ? hasil : []);
      })
      .catch((err) => {
        console.error('Gagal memuat jam kosong:', err);
        if (aktif) setError('Jam kosong gagal dimuat. Silakan coba lagi.');
      })
      .finally(() => {
        if (aktif) setLoadingSlot(false);
      });

    return () => {
      aktif = false;
    };
  }, [bolehPesan, layananId, stafId, tanggal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedLayanan || !selectedStaf || !tanggal || !jamMulai) {
      setError('Lengkapi layanan, staf, tanggal, dan jam reservasi.');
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
        setError(hasil?.error || 'Reservasi gagal dibuat.');
        return;
      }

      setHasilReservasi(hasil.data);
      setIsModalOpen(true);
    } catch (err) {
      console.error('Gagal membuat reservasi:', err);
      setError('Terjadi kesalahan saat membuat reservasi. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setHasilReservasi(null);
    setMetodeTersimpan('');
    setTanggal('');
    setJamMulai('');
    setSlots([]);
    setError('');
  };

  // Tampilan setelah reservasi tersimpan
  if (hasilReservasi) {
    return (
      <>
        <div className="max-w-lg mx-auto bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />

          <h3 className="text-2xl font-bold text-gray-800">Reservasi Tersimpan</h3>

          <p className="text-sm text-gray-500 mt-3">
            <strong>{selectedLayanan?.nama}</strong> bersama{' '}
            <strong>{selectedStaf?.nama}</strong> pada {tanggal}, pukul {jamMulai} WIB.
          </p>

          <p className="text-sm font-bold text-pink-600 mt-2">
            Total: Rp {formatRupiah(hasilReservasi.total_biaya)}
          </p>

          <p className="text-xs text-gray-500 mt-2">
            Nomor reservasi: {hasilReservasi.id}
          </p>

          <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3 mt-4">
            Status: menunggu konfirmasi admin.
            {metodeTersimpan
              ? ` Metode pembayaran: ${metodeTersimpan}.`
              : ' Pilih metode pembayaran supaya admin bisa memprosesnya.'}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            {!metodeTersimpan && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="bg-pink-500 hover:bg-pink-600 text-white px-6 py-2 rounded-lg text-sm font-medium transition"
              >
                Pilih Metode Pembayaran
              </button>
            )}
            <Link
              href="/dashboard"
              className="border border-gray-200 text-gray-700 hover:bg-gray-50 px-6 py-2 rounded-lg text-sm font-medium transition"
            >
              Lihat Reservasi Saya
            </Link>
            <button
              type="button"
              onClick={resetForm}
              className="border border-gray-200 text-gray-700 hover:bg-gray-50 px-6 py-2 rounded-lg text-sm font-medium transition"
            >
              Buat Reservasi Lain
            </button>
          </div>
        </div>

        <PaymentModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          bookingData={{
            layanan: selectedLayanan,
            staf: selectedStaf,
            tanggal,
            jamMulai,
            reservasiId: hasilReservasi.id,
            totalBiaya: hasilReservasi.total_biaya,
          }}
          onPaymentSuccess={(metode) => setMetodeTersimpan(metode)}
        />
      </>
    );
  }

  const siapKirim = !isSubmitting && bolehPesan && selectedLayanan && selectedStaf && tanggal && jamMulai;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
      <h3 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b border-gray-100">
        Jadwal & Konfirmasi Reservasi
      </h3>

      {user === null && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Masuk dulu untuk membuat reservasi.{' '}
          <Link href="/login" className="font-semibold underline">
            Masuk
          </Link>{' '}
          atau{' '}
          <Link href="/register" className="font-semibold underline">
            daftar akun
          </Link>
          .
        </div>
      )}

      {user && user.jenis_akun !== 'pelanggan' && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Reservasi hanya bisa dibuat dengan akun pelanggan.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-pink-50/50 p-4 rounded-xl border border-pink-100">
          <div>
            <span className="block text-xs text-gray-500 font-medium">Layanan</span>
            <span className="font-semibold text-gray-800">
              {selectedLayanan?.nama || 'Belum dipilih'}
            </span>

            {selectedLayanan && (
              <p className="text-xs text-pink-600 font-bold mt-1">
                Rp {formatRupiah(selectedLayanan.harga)} ({selectedLayanan.durasi_menit} menit)
              </p>
            )}
          </div>

          <div>
            <span className="block text-xs text-gray-500 font-medium">Staf / Stylist</span>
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
            min={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })}
            required
            className="w-full p-2.5 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Clock className="w-4 h-4 inline mr-2 text-pink-500" />
            Pilih Jam Kedatangan
          </label>

          {!selectedLayanan || !selectedStaf || !tanggal ? (
            <p className="text-xs text-gray-500">
              Pilih layanan, staf, dan tanggal untuk melihat jam yang kosong.
            </p>
          ) : loadingSlot ? (
            <p className="text-xs text-gray-500 flex items-center gap-2">
              <LoaderCircle className="w-4 h-4 animate-spin" /> Memuat jam kosong...
            </p>
          ) : slots.length === 0 ? (
            <p className="text-xs text-gray-500">
              {bolehPesan
                ? 'Tidak ada jam kosong di tanggal ini. Coba tanggal atau staf lain.'
                : 'Jam kosong tampil setelah kamu masuk sebagai pelanggan.'}
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {slots.map((jam) => (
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
          )}

          {jamMulai && (
            <p className="text-xs text-gray-500 mt-2">
              Estimasi selesai:{' '}
              <strong className="text-gray-700">{jamSelesai} WIB</strong>
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!siapKirim}
          className={`w-full py-3 rounded-xl font-semibold transition text-sm flex items-center justify-center gap-2 ${
            siapKirim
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
            'Buat Reservasi'
          )}
        </button>
      </form>
    </div>
  );
}