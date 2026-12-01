
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Scissors, Clock3, Sparkles } from 'lucide-react';

import { daftarLayanan } from '@/app/actions/katalog';
import ServiceCard from '@/components/ServiceCard';
import { useBookingSelection } from '@/app/context/BookingSelectionContext';

const rupiah = (angka) =>
  Number(angka || 0).toLocaleString('id-ID');

export default function LayananPage() {
  const [layanan, setLayanan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const {
    selectedLayanan,
    pilihLayanan,
    hapusSemuaPilihan,
    siap,
  } = useBookingSelection();

  useEffect(() => {
    async function muatLayanan() {
      try {
        setLoading(true);
        setError('');

        const hasil = await daftarLayanan();
        setLayanan(Array.isArray(hasil) ? hasil : []);
      } catch (err) {
        console.error('Gagal memuat layanan:', err);
        setError('Layanan belum berhasil dimuat. Silakan coba lagi.');
      } finally {
        setLoading(false);
      }
    }

    muatLayanan();
  }, []);

  const totalHarga = selectedLayanan.reduce(
    (total, item) => total + Number(item.harga || 0),
    0
  );

  const totalDurasi = selectedLayanan.reduce(
    (total, item) => total + Number(item.durasi_menit || 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#f8f5f1] text-[#292725]">
      <section className="border-b border-[#e9e1da] px-6 py-20 sm:px-10 lg:px-20">
        <div className="mx-auto max-w-7xl">
          <p className="mb-5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#946b70]">
            <Sparkles size={14} />
            Discover Your Beauty
          </p>

          <h1 className="max-w-3xl font-serif text-5xl leading-tight sm:text-6xl lg:text-7xl">
            Perawatan yang
            <span className="block italic text-[#794650]">
              membuatmu bersinar.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-sm leading-7 text-[#817873]">
            Temukan berbagai pilihan perawatan kecantikan yang dirancang
            untuk memberikan pengalaman terbaik bagi dirimu.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16 sm:px-10 lg:px-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#946b70]">
              Our Treatments
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl">
              Pilihan Layanan
            </h2>
          </div>

          <p className="text-xs text-[#817873]">
            {layanan.length} layanan tersedia
          </p>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-[#817873]">
            Memuat daftar layanan...
          </div>
        ) : error ? (
          <div className="border border-red-200 bg-white p-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 text-xs font-semibold text-[#794650] underline"
            >
              Muat ulang
            </button>
          </div>
        ) : layanan.length === 0 ? (
          <div className="border border-[#e9e1da] bg-white p-12 text-center">
            <Scissors className="mx-auto mb-4 text-[#946b70]" size={32} />
            <h3 className="font-serif text-2xl">Belum ada layanan</h3>
            <p className="mt-2 text-sm text-[#817873]">
              Saat ini belum ada layanan aktif yang tersedia.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
      </section>

      {siap && selectedLayanan.length > 0 && (
        <div className="sticky bottom-0 z-40 border-t border-[#e9e1da] bg-[#fffdfa]/95 px-6 py-5 shadow-lg backdrop-blur sm:px-10">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#946b70]">
                Pilihanmu ({selectedLayanan.length} layanan)
              </p>

              <p className="mt-1 font-serif text-xl text-[#794650]">
                Rp {rupiah(totalHarga)}
              </p>

              <p className="mt-1 flex items-center gap-1 text-xs text-[#817873]">
                <Clock3 size={13} />
                Total durasi {totalDurasi} menit
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={hapusSemuaPilihan}
                className="px-4 py-3 text-xs font-semibold text-[#817873] underline"
              >
                Hapus pilihan
              </button>

              <Link
                href="/staf"
                className="flex items-center gap-3 bg-[#794650] px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-[#603640]"
              >
                Pilih Staf
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {siap && selectedLayanan.length === 0 && !loading && (
        <div className="mx-auto max-w-7xl px-6 pb-12 text-center text-xs text-[#817873]">
          Pilih satu atau beberapa layanan untuk melanjutkan reservasi.
        </div>
      )}
    </main>
  );
}
