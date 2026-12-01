
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Scissors,
  UserRound,
  CreditCard,
  ArrowRight,
} from 'lucide-react';

import PaymentModal from './PaymentModal';
import { buatReservasi, slotTersedia } from '@/app/actions/reservasi';
import { penggunaSaatIni } from '@/app/actions/auth';

const formatRupiah = (angka) =>
  Number(angka || 0).toLocaleString('id-ID');

const hitungJamSelesai = (jam, durasi) => {
  if (!jam || !durasi) return '';

  const [h, m] = jam.split(':').map(Number);
  const total = h * 60 + m + Number(durasi);

  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export default function BookingForm({ selectedLayanan, selectedStaf }) {
  const [user, setUser] = useState(undefined);
  const [tanggal, setTanggal] = useState('');
  const [jamMulai, setJamMulai] = useState('');
  const [slots, setSlots] = useState([]);
  const [loadingSlot, setLoadingSlot] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasilReservasi, setHasilReservasi] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [metodeTersimpan, setMetodeTersimpan] = useState('');

  const layananList = useMemo(() => {
    if (!selectedLayanan) return [];

    const daftar = Array.isArray(selectedLayanan)
      ? selectedLayanan
      : [selectedLayanan];

    return daftar.filter((item) => item?.id);
  }, [selectedLayanan]);

  const layananIds = useMemo(
    () => layananList.map((item) => item.id),
    [layananList]
  );

  const layananKey = layananIds.join('|');

  const totalBiaya = layananList.reduce(
    (total, item) => total + Number(item.harga || 0),
    0
  );

  const totalDurasi = layananList.reduce(
    (total, item) => total + Number(item.durasi_menit || 0),
    0
  );

  const jamSelesai = hitungJamSelesai(jamMulai, totalDurasi);
  const stafId = selectedStaf?.id;
  const bolehPesan = user?.jenis_akun === 'pelanggan';

  useEffect(() => {
    let aktif = true;

    async function muatPengguna() {
      try {
        const hasil = await penggunaSaatIni();

        if (aktif) setUser(hasil ?? null);
      } catch (err) {
        console.error('Gagal memeriksa pengguna:', err);
        if (aktif) setUser(null);
      }
    }

    muatPengguna();

    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    let aktif = true;

    setJamMulai('');
    setSlots([]);
    setError('');
    setLoadingSlot(false);

    if (!bolehPesan || layananIds.length === 0 || !stafId || !tanggal) {
      return () => {
        aktif = false;
      };
    }

    async function muatSlot() {
      setLoadingSlot(true);

      try {
        const hasil = await slotTersedia(stafId, layananIds, tanggal);

        if (aktif) setSlots(Array.isArray(hasil) ? hasil : []);
      } catch (err) {
        console.error('Gagal memuat jam kosong:', err);

        if (aktif) {
          setError('Jam kosong gagal dimuat. Silakan coba lagi.');
        }
      } finally {
        if (aktif) setLoadingSlot(false);
      }
    }

    muatSlot();

    return () => {
      aktif = false;
    };
  }, [bolehPesan, layananKey, stafId, tanggal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (layananIds.length === 0) {
      setError('Pilih minimal satu layanan.');
      return;
    }

    if (!stafId || !tanggal || !jamMulai) {
      setError('Lengkapi staf, tanggal, dan jam reservasi.');
      return;
    }

    if (!bolehPesan) {
      setError('Silakan masuk sebagai pelanggan terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);

    try {
      const hasil = await buatReservasi({
        layanan_ids: layananIds,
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

      setError(
        'Terjadi kesalahan saat membuat reservasi. Silakan coba lagi.'
      );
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
    setIsModalOpen(false);
  };

  const bookingData = hasilReservasi
    ? {
        layananList,
        staf: selectedStaf,
        tanggal,
        jamMulai,
        reservasiId: hasilReservasi.id,
        totalBiaya: hasilReservasi.total_biaya,
      }
    : null;

  const siapKirim =
    !isSubmitting &&
    !loadingSlot &&
    bolehPesan &&
    layananIds.length > 0 &&
    Boolean(stafId) &&
    Boolean(tanggal) &&
    Boolean(jamMulai) &&
    slots.includes(jamMulai);

  if (hasilReservasi) {
    return (
      <>
        <div className="mx-auto max-w-2xl rounded-2xl border border-[#e9ded4] bg-[#fffdf9] p-6 shadow-sm md:p-9">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#edf1e9]">
            <CheckCircle2 className="h-9 w-9 text-[#64775d]" />
          </div>

          <div className="mt-5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a16b61]">
              Booking Confirmation
            </p>

            <h3 className="mt-2 font-serif text-3xl text-[#542e32]">
              Reservasi Berhasil
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#88766d]">
              Reservasimu sudah tersimpan. Berikut detail kunjunganmu bersama
              Salon Triluna.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-[#e9ded4] bg-[#faf7f2] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a16b61]">
              Detail Reservasi
            </p>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#88766d]">Layanan</span>
                <span className="text-right font-medium text-[#49332e]">
                  {layananList.map((item) => item.nama).join(', ')}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#88766d]">Beauty Expert</span>
                <span className="font-medium text-[#49332e]">
                  {selectedStaf?.nama}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#88766d]">Tanggal</span>
                <span className="font-medium text-[#49332e]">{tanggal}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#88766d]">Waktu</span>
                <span className="font-medium text-[#49332e]">
                  {jamMulai}–{jamSelesai} WIB
                </span>
              </div>
            </div>

            <div className="mt-5 border-t border-[#e5d8ce] pt-4">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-[#49332e]">Total Biaya</span>
                <span className="font-semibold text-[#8b4b50]">
                  Rp {formatRupiah(hasilReservasi.total_biaya)}
                </span>
              </div>

              <p className="mt-2 text-xs text-[#88766d]">
                Total durasi: {hasilReservasi.total_durasi || totalDurasi} menit
              </p>
            </div>
          </div>

          <p className="mt-4 break-all text-center text-xs text-[#88766d]">
            Nomor reservasi: {hasilReservasi.id}
          </p>

          <div className="mt-5 rounded-xl border border-[#eadbc7] bg-[#fbf4e8] p-4 text-sm text-[#795d3d]">
            <p className="font-semibold">Status: Menunggu Konfirmasi Admin</p>
            <p className="mt-1 text-xs leading-6">
              {metodeTersimpan
                ? `Metode pembayaran: ${metodeTersimpan}.`
                : 'Silakan pilih metode pembayaran untuk melanjutkan.'}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {!metodeTersimpan && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#542e32] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#704247]"
              >
                <CreditCard size={16} />
                Pilih Pembayaran
              </button>
            )}

            <Link
              href="/dashboard"
              className="flex flex-1 items-center justify-center gap-2 rounded-full border border-[#d9c9be] px-5 py-3 text-sm font-medium text-[#542e32] transition hover:bg-[#f5eee7]"
            >
              Lihat Reservasi
              <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            onClick={resetForm}
            className="mt-4 w-full text-center text-xs text-[#9b8177] underline underline-offset-4 hover:text-[#542e32]"
          >
            Buat reservasi lainnya
          </button>
        </div>

        <PaymentModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          bookingData={bookingData}
          onPaymentSuccess={(metode) => setMetodeTersimpan(metode)}
        />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#e9ded4] bg-[#fffdf9] shadow-sm">
      <div className="border-b border-[#e9ded4] px-6 py-5 md:px-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a16b61]">
          Complete Your Booking
        </p>

        <h3 className="mt-2 font-serif text-2xl text-[#542e32]">
          Jadwal & Konfirmasi Reservasi
        </h3>

        <p className="mt-2 text-sm leading-6 text-[#88766d]">
          Lengkapi detail kunjunganmu untuk menikmati pengalaman perawatan di
          Salon Triluna.
        </p>
      </div>

      <div className="p-6 md:p-8">
        {user === undefined && (
          <div className="mb-5 flex items-center gap-2 rounded-lg bg-[#f7f1e9] p-3 text-sm text-[#806e66]">
            <LoaderCircle size={16} className="animate-spin" />
            Memeriksa akun...
          </div>
        )}

        {user === null && (
          <div className="mb-5 rounded-xl border border-[#eadbc7] bg-[#fbf4e8] p-4 text-sm leading-6 text-[#795d3d]">
            Masuk terlebih dahulu untuk membuat reservasi.
            <div className="mt-2 flex gap-3">
              <Link href="/login" className="font-semibold underline">
                Masuk
              </Link>
              <Link href="/register" className="font-semibold underline">
                Daftar akun
              </Link>
            </div>
          </div>
        )}

        {user && user.jenis_akun !== 'pelanggan' && (
          <div className="mb-5 rounded-xl border border-[#eadbc7] bg-[#fbf4e8] p-4 text-sm text-[#795d3d]">
            Reservasi hanya bisa dibuat menggunakan akun pelanggan.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h4 className="font-serif text-lg text-[#542e32]">
                Ringkasan Pilihan
              </h4>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#a18b7e]">
                Your Selection
              </span>
            </div>

            <div className="rounded-xl border border-[#e9ded4] bg-[#faf7f2] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#a16b61]">
                <Scissors size={14} />
                Layanan yang Dipilih ({layananList.length})
              </div>

              {layananList.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {layananList.map((item, index) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4"
                    >
                      <div className="flex gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#eadbd2] text-xs text-[#75474a]">
                          {index + 1}
                        </span>
                        <span className="text-sm font-medium text-[#49332e]">
                          {item.nama}
                        </span>
                      </div>

                      <span className="shrink-0 text-sm text-[#75474a]">
                        Rp {formatRupiah(item.harga)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#9b8b81]">
                  Belum ada layanan dipilih.
                </p>
              )}

              <div className="mt-5 space-y-3 border-t border-[#e5d8ce] pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-[#88766d]">Total Durasi</span>
                  <span className="font-medium text-[#49332e]">
                    {totalDurasi} menit
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#49332e]">
                    Total Biaya
                  </span>
                  <span className="font-serif text-xl font-semibold text-[#8b4b50]">
                    Rp {formatRupiah(totalBiaya)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#e9ded4] px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f0e6df]">
                <UserRound size={18} className="text-[#75474a]" />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#a18b7e]">
                  Beauty Expert
                </p>
                <p className="mt-1 text-sm font-medium text-[#49332e]">
                  {selectedStaf?.nama || 'Belum dipilih'}
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-[#e9ded4] pt-7">
            <h4 className="mb-4 font-serif text-lg text-[#542e32]">
              Jadwal Kunjungan
            </h4>

            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-[#59443d]">
              <CalendarIcon size={16} className="text-[#a16b61]" />
              Pilih Tanggal
            </label>

            <input
              type="date"
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setJamMulai('');
                setError('');
              }}
              min={new Date().toLocaleDateString('en-CA', {
                timeZone: 'Asia/Jakarta',
              })}
              required
              className="w-full rounded-lg border border-[#dfd1c6] bg-white px-4 py-3 text-sm text-[#49332e] outline-none transition focus:border-[#8b4b50] focus:ring-2 focus:ring-[#8b4b50]/10"
            />

            <div className="mb-3 mt-6 flex items-center gap-2 text-sm font-medium text-[#59443d]">
              <Clock size={16} className="text-[#a16b61]" />
              Pilih Jam Kedatangan
            </div>

            {layananIds.length === 0 || !stafId || !tanggal ? (
              <div className="rounded-lg border border-dashed border-[#dfd1c6] bg-[#faf7f2] p-5 text-center">
                <Clock className="mx-auto h-6 w-6 text-[#b49b8c]" />
                <p className="mt-2 text-xs leading-6 text-[#9b8b81]">
                  Pilih layanan, beauty expert, dan tanggal untuk melihat jam
                  yang tersedia.
                </p>
              </div>
            ) : loadingSlot ? (
              <div className="flex items-center justify-center gap-2 rounded-lg bg-[#faf7f2] p-5 text-sm text-[#88766d]">
                <LoaderCircle size={17} className="animate-spin" />
                Memuat jam tersedia...
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-lg bg-[#faf7f2] p-5 text-center text-xs leading-6 text-[#88766d]">
                {bolehPesan
                  ? 'Belum ada jam tersedia pada tanggal tersebut. Silakan pilih tanggal lain.'
                  : 'Jam tersedia akan ditampilkan setelah kamu masuk sebagai pelanggan.'}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((jam) => (
                  <button
                    type="button"
                    key={jam}
                    onClick={() => {
                      setJamMulai(jam);
                      setError('');
                    }}
                    className={`rounded-lg border px-3 py-3 text-sm font-medium transition ${
                      jamMulai === jam
                        ? 'border-[#542e32] bg-[#542e32] text-white'
                        : 'border-[#dfd1c6] bg-white text-[#59443d] hover:border-[#8b4b50] hover:bg-[#faf7f2]'
                    }`}
                  >
                    {jam}
                  </button>
                ))}
              </div>
            )}

            {jamMulai && (
              <div className="mt-3 rounded-lg bg-[#edf1e9] px-4 py-3 text-xs text-[#596b51]">
                Estimasi waktu selesai: <strong>{jamSelesai} WIB</strong>
              </div>
            )}
          </section>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#e7c9c5] bg-[#fbefed] p-4 text-sm text-[#984e4b]"
            >
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="border-t border-[#e9ded4] pt-6">
            <button
              type="submit"
              disabled={!siapKirim}
              className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-semibold tracking-wide transition ${
                siapKirim
                  ? 'bg-[#542e32] text-white shadow-md hover:bg-[#704247]'
                  : 'cursor-not-allowed bg-[#e8ded7] text-[#a18f84]'
              }`}
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Menyimpan Reservasi...
                </>
              ) : (
                <>
                  Buat Reservasi
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[11px] leading-5 text-[#a18b7e]">
              Pastikan layanan, beauty expert, dan jadwal yang kamu pilih sudah
              sesuai sebelum melanjutkan.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
