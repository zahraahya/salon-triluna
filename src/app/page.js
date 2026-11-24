
'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import ServiceCard from '@/components/ServiceCard';
import StaffCard from '@/components/StaffCard';
import BookingForm from '@/components/BookingForm';
import GallerySection from '@/components/GallerySection';
import {
  daftarLayanan,
  daftarStafUntukLayanan,
} from '@/app/actions/katalog';

export default function Home() {
  const [layanan, setLayanan] = useState([]);
  const [staf, setStaf] = useState([]);
  const [selectedLayanan, setSelectedLayanan] = useState(null);
  const [selectedStaf, setSelectedStaf] = useState(null);

  const [loadingLayanan, setLoadingLayanan] = useState(true);
  const [loadingStaf, setLoadingStaf] = useState(false);
  const [errorLayanan, setErrorLayanan] = useState('');
  const [errorStaf, setErrorStaf] = useState('');

  // Ambil katalog layanan langsung dari database.
  useEffect(() => {
    let aktif = true;

    async function muatLayanan() {
      try {
        setLoadingLayanan(true);
        setErrorLayanan('');

        const hasil = await daftarLayanan();

        if (!aktif) return;

        setLayanan(Array.isArray(hasil) ? hasil : []);
      } catch (error) {
        console.error('Gagal memuat layanan:', error);

        if (aktif) {
          setErrorLayanan(
            'Layanan gagal dimuat dari database. Periksa koneksi backend.'
          );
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

  // Ambil hanya staf yang terhubung dengan layanan terpilih.
  useEffect(() => {
    let aktif = true;

    async function muatStaf() {
      if (!selectedLayanan?.id) {
        setStaf([]);
        setLoadingStaf(false);
        setErrorStaf('');
        return;
      }

      try {
        setLoadingStaf(true);
        setErrorStaf('');

        const hasil = await daftarStafUntukLayanan(
          selectedLayanan.id
        );

        if (!aktif) return;

        setStaf(Array.isArray(hasil) ? hasil : []);
      } catch (error) {
        console.error('Gagal memuat staf:', error);

        if (aktif) {
          setErrorStaf(
            'Staf gagal dimuat. Silakan coba pilih layanan kembali.'
          );
        }
      } finally {
        if (aktif) setLoadingStaf(false);
      }
    }

    muatStaf();

    return () => {
      aktif = false;
    };
  }, [selectedLayanan?.id]);

  function pilihLayanan(item) {
    // Pastikan pilihan layanan membawa ID asli dari database.
    if (!item?.id) {
      setErrorLayanan('Layanan tidak memiliki ID database yang valid.');
      return;
    }

    setSelectedLayanan(item);
    setSelectedStaf(null);
    setStaf([]);
    setErrorStaf('');

    document.getElementById('staf')?.scrollIntoView({
      behavior: 'smooth',
    });
  }

  function pilihStaf(item) {
    if (!item?.id) {
      setErrorStaf('Staf tidak memiliki ID database yang valid.');
      return;
    }

    setSelectedStaf(item);

    document.getElementById('reservasi')?.scrollIntoView({
      behavior: 'smooth',
    });
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      <Navbar />

      <div className="mx-auto mt-8 max-w-6xl px-4">
        {/* Banner */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Sistem Reservasi Salon
          </h1>

          <p className="mt-2 text-gray-500">
            Pilih layanan, tentukan staf favoritmu, dan nikmati
            perawatan rambut serta kecantikan terbaik.
          </p>
        </div>

        {/* 1. Katalog layanan dari database */}
        <section id="layanan" className="mb-12">
          <h2 className="mb-4 border-l-4 border-pink-500 pl-3 text-xl font-bold text-gray-800">
            1. Pilih Layanan Salon
          </h2>

          {loadingLayanan && (
            <p className="py-8 text-center text-sm text-gray-500">
              Memuat layanan dari database...
            </p>
          )}

          {errorLayanan && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {errorLayanan}
            </div>
          )}

          {!loadingLayanan && !errorLayanan && layanan.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Belum ada layanan aktif di database. Pastikan tabel
              layanan sudah memiliki data dan kolom aktif bernilai true.
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {layanan.map((item) => (
              <div key={item.id} className="relative">
                <ServiceCard
                  layanan={item}
                  onSelect={pilihLayanan}
                />

                {selectedLayanan?.id === item.id && (
                  <div className="mt-2 text-center text-sm font-semibold text-pink-600">
                    ✓ Layanan dipilih
                  </div>
                )}
              </div>
            ))}
          </div>

          {errorLayanan && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-600"
            >
              Muat Ulang Layanan
            </button>
          )}
        </section>

        {/* 2. Staf sesuai layanan */}
        <section id="staf" className="mb-12">
          <h2 className="mb-2 border-l-4 border-pink-500 pl-3 text-xl font-bold text-gray-800">
            2. Pilih Staf / Hair Stylist
          </h2>

          {selectedLayanan && (
            <p className="mb-4 text-sm font-medium text-pink-600">
              Layanan terpilih:{' '}
              <span className="underline">
                {selectedLayanan.nama}
              </span>
            </p>
          )}

          {!selectedLayanan && (
            <p className="mb-4 text-sm text-gray-500">
              Pilih layanan terlebih dahulu untuk melihat staf yang
              tersedia untuk layanan tersebut.
            </p>
          )}

          {loadingStaf && (
            <p className="py-6 text-center text-sm text-gray-500">
              Memuat staf...
            </p>
          )}

          {errorStaf && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {errorStaf}
            </div>
          )}

          {selectedLayanan &&
            !loadingStaf &&
            !errorStaf &&
            staf.length === 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Belum ada staf yang terhubung dengan layanan ini.
                Periksa relasi pada tabel staf_layanan di database.
              </div>
            )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {staf.map((item) => (
              <div key={item.id}>
                <StaffCard
                  staf={item}
                  isSelected={selectedStaf?.id === item.id}
                  onSelect={pilihStaf}
                />
              </div>
            ))}
          </div>

          {selectedStaf && (
            <p className="mt-3 text-sm font-medium text-emerald-700">
              ✓ Staf terpilih: {selectedStaf.nama}
            </p>
          )}
        </section>

        {/* 3. Galeri */}
        <GallerySection />

        {/* 4. Reservasi */}
        <section id="reservasi">
          <h2 className="mb-4 border-l-4 border-pink-500 pl-3 text-xl font-bold text-gray-800">
            3. Jadwal & Konfirmasi Reservasi
          </h2>

          <BookingForm
            selectedLayanan={selectedLayanan}
            selectedStaf={selectedStaf}
          />
        </section>
      </div>
    </main>
  );
}
