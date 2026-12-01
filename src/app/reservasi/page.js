
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import { daftarLayanan, daftarStafUntukLayanan } from '@/app/actions/katalog';
import { useBookingSelection } from '@/app/context/BookingSelectionContext';
import ServiceCard from '@/components/ServiceCard';
import StaffCard from '@/components/StaffCard';
import BookingForm from '@/components/BookingForm';

export default function ReservasiPage() {
  const {
    selectedLayanan,
    selectedStaf,
    pilihLayanan,
    setSelectedStaf,
  } = useBookingSelection();

  const [layanan, setLayanan] = useState([]);
  const [staf, setStaf] = useState([]);
  const [loadingLayanan, setLoadingLayanan] = useState(true);
  const [loadingStaf, setLoadingStaf] = useState(false);
  const [error, setError] = useState('');

  const layananIds = useMemo(
    () => selectedLayanan.map((item) => item.id),
    [selectedLayanan]
  );

  const layananKey = layananIds.join('|');

  useEffect(() => {
    let aktif = true;

    async function muatLayanan() {
      try {
        setLoadingLayanan(true);
        const hasil = await daftarLayanan();

        if (aktif) {
          setLayanan(Array.isArray(hasil) ? hasil : []);
          setError('');
        }
      } catch (err) {
        console.error('Gagal memuat layanan:', err);

        if (aktif) {
          setError('Layanan belum dapat dimuat. Periksa koneksi database.');
        }
      } finally {
        if (aktif) setLoadingLayanan(false);
      }
    }

    muatLayanan();

    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    let aktif = true;

    async function muatStaf() {
      if (layananIds.length === 0) {
        setStaf([]);
        setSelectedStaf(null);
        return;
      }

      try {
        setLoadingStaf(true);
        const hasil = await daftarStafUntukLayanan(layananIds);

        if (aktif) {
          setStaf(Array.isArray(hasil) ? hasil : []);
        }
      } catch (err) {
        console.error('Gagal memuat staf:', err);

        if (aktif) setStaf([]);
      } finally {
        if (aktif) setLoadingStaf(false);
      }
    }

    muatStaf();

    return () => {
      aktif = false;
    };
  }, [layananKey]);

  return (
    <main className="min-h-screen bg-[#faf7f2] text-[#382521]">
      <section className="px-6 pb-14 pt-20 text-center md:pt-28">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#a16b61]">
          Book Your Experience
        </p>

        <h1 className="mt-4 font-serif text-4xl md:text-6xl">
          Your Beauty, Your Time.
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-[#806e66]">
          Pilih perawatan, tentukan beauty expert, dan jadwalkan
          kunjunganmu bersama Salon Triluna.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-12">
          <div className="mb-7 flex items-center gap-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#542e32] font-serif text-lg text-white">
              01
            </span>
            <div>
              <h2 className="font-serif text-2xl">Pilih Layanan</h2>
              <p className="mt-1 text-sm text-[#8b7970]">
                Kamu bisa memilih lebih dari satu perawatan.
              </p>
            </div>
          </div>

          {loadingLayanan ? (
            <p className="py-8 text-center text-sm text-[#806e66]">
              Memuat pilihan layanan...
            </p>
          ) : error ? (
            <div className="rounded-xl border border-[#e8ddd3] bg-white p-8 text-center">
              <p className="text-sm text-[#806e66]">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 rounded-full bg-[#542e32] px-6 py-2 text-sm text-white"
              >
                Coba Lagi
              </button>
            </div>
          ) : layanan.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-[#806e66]">
              Belum ada layanan yang tersedia.
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {layanan.map((item) => (
                <ServiceCard
                  key={item.id}
                  layanan={item}
                  isSelected={selectedLayanan.some(
                    (pilihan) => pilihan.id === item.id
                  )}
                  onSelect={pilihLayanan}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mb-12 border-t border-[#e8ddd3] pt-10">
          <div className="mb-7 flex items-center gap-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#542e32] font-serif text-lg text-white">
              02
            </span>
            <div>
              <h2 className="font-serif text-2xl">Pilih Beauty Expert</h2>
              <p className="mt-1 text-sm text-[#8b7970]">
                Pilih staf yang sesuai dengan perawatanmu.
              </p>
            </div>
          </div>

          {layananIds.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-[#806e66]">
              Pilih layanan terlebih dahulu untuk melihat beauty expert yang tersedia.
            </p>
          ) : loadingStaf ? (
            <p className="py-8 text-center text-sm text-[#806e66]">
              Memuat beauty expert...
            </p>
          ) : staf.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-[#806e66]">
              Belum ada staf yang tersedia untuk kombinasi layanan tersebut.
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {staf.map((item) => (
                <StaffCard
                  key={item.id}
                  staf={item}
                  isSelected={selectedStaf?.id === item.id}
                  onSelect={setSelectedStaf}
                />
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-[#e8ddd3] pt-10">
          <div className="mb-7 flex items-center gap-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#542e32] font-serif text-lg text-white">
              03
            </span>
            <div>
              <h2 className="font-serif text-2xl">Jadwal & Pembayaran</h2>
              <p className="mt-1 text-sm text-[#8b7970]">
                Tentukan waktu kunjungan dan konfirmasi reservasimu.
              </p>
            </div>
          </div>

          <BookingForm
            selectedLayanan={selectedLayanan}
            selectedStaf={selectedStaf}
          />

          <div className="mt-8 text-center">
            <Link
              href="/layanan"
              className="text-sm text-[#a16b61] underline underline-offset-4 hover:text-[#542e32]"
            >
              Kembali melihat semua layanan
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
