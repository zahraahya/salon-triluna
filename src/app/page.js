
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  Sparkles,
} from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f8f5f1] text-[#292725]">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#e9e1da]">
        <div className="mx-auto grid min-h-[590px] max-w-[1400px] items-center gap-12 px-6 py-20 md:px-12 lg:grid-cols-[1.15fr_0.85fr] lg:px-20 lg:py-24">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-8 flex items-center gap-3">
              <span className="h-px w-10 bg-[#794650]" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#794650]">
                Beauty · Care · Confidence
              </p>
            </div>

            <h1 className="font-serif text-[52px] leading-[1.08] tracking-[-0.035em] sm:text-6xl lg:text-[76px]">
              Waktunya
              <br />
              merawat diri,
              <br />
              <span className="italic text-[#794650]">
                dengan cara
              </span>
              <br />
              yang istimewa.
            </h1>

            <p className="mt-8 max-w-md text-sm leading-8 text-[#817873] sm:text-base">
              Temukan waktu untuk dirimu sendiri. Nikmati pengalaman
              perawatan kecantikan yang nyaman dan personal bersama
              Salon Triluna.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link
                href="/layanan"
                className="group inline-flex items-center gap-4 bg-[#794650] px-7 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#603640]"
              >
                Jelajahi Layanan
                <ArrowUpRight
                  size={16}
                  className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>

              <Link
                href="/reservasi"
                className="inline-flex items-center gap-2 border-b border-[#bca9a0] pb-2 text-xs font-semibold tracking-wide text-[#625b56] transition hover:border-[#794650] hover:text-[#794650]"
              >
                Buat Reservasi
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="mt-16 flex items-center gap-5 border-t border-[#e5dcd4] pt-6">
              <div className="flex -space-x-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f8f5f1] bg-[#e8d9d2] text-[#794650]">
                  <Heart size={14} />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#f8f5f1] bg-[#d9c6ba] text-[#794650]">
                  <Sparkles size={14} />
                </span>
              </div>

              <p className="text-[11px] leading-5 text-[#817873]">
                Luangkan waktu untuk diri sendiri.
                <br />
                <span className="font-semibold text-[#625b56]">
                  You deserve to feel beautiful.
                </span>
              </p>
            </div>
          </div>

          {/* VISUAL */}
          <div className="relative mx-auto w-full max-w-[470px] lg:ml-auto">
            <div className="absolute -right-5 -top-5 h-40 w-40 border border-[#c9aaa2]" />
            <div className="absolute -bottom-5 -left-5 h-40 w-40 border border-[#c9aaa2]" />

            <div className="relative flex aspect-[4/5] flex-col justify-between overflow-hidden bg-[#e8ddd3] p-8 sm:p-10">
              <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/3 -translate-y-1/3 rounded-full border border-[#c9aaa2]/70" />
              <div className="absolute bottom-10 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full border border-[#c9aaa2]/70" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-serif text-2xl italic text-[#794650]">
                  T.
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#8c7169]">
                  Salon Triluna
                </span>
              </div>

              <div className="relative z-10 mx-auto flex w-full max-w-[280px] flex-1 flex-col items-center justify-center text-center">
                <div className="mb-6 flex h-36 w-36 items-center justify-center rounded-full border border-[#b9988e] sm:h-44 sm:w-44">
                  <div className="flex h-[82%] w-[82%] items-center justify-center rounded-full border border-[#b9988e]/70">
                    <Sparkles
                      size={54}
                      strokeWidth={0.8}
                      className="text-[#794650]"
                    />
                  </div>
                </div>

                <p className="font-serif text-4xl italic leading-tight text-[#794650] sm:text-5xl">
                  Beauty
                  <br />
                  begins with you.
                </p>

                <p className="mt-5 text-[9px] font-semibold uppercase tracking-[0.28em] text-[#8c7169]">
                  A moment for yourself
                </p>
              </div>

              <div className="relative z-10 flex items-end justify-between border-t border-[#c9aaa2] pt-5">
                <span className="text-[9px] uppercase tracking-[0.2em] text-[#8c7169]">
                  Beauty & Self Care
                </span>
                <span className="font-serif text-2xl italic text-[#794650]">
                  01
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-[1400px] px-6 py-20 md:px-12 lg:px-20 lg:py-28">
        <div className="grid gap-8 md:grid-cols-[0.7fr_1.3fr] md:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#794650]">
              Welcome to Triluna
            </p>
            <p className="mt-4 font-serif text-4xl italic text-[#794650]">
              A little time,
              <br />
              just for you.
            </p>
          </div>

          <div className="max-w-2xl md:ml-auto">
            <h2 className="font-serif text-3xl leading-snug sm:text-4xl">
              Karena merawat diri bukan sekadar rutinitas, tetapi
              bentuk apresiasi untuk dirimu sendiri.
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-8 text-[#817873]">
              Pilih perawatan yang kamu butuhkan, kenali beauty experts kami,
              dan atur jadwal kunjungan dengan lebih mudah melalui
              sistem reservasi Salon Triluna.
            </p>
          </div>
        </div>
      </section>

      {/* NAVIGATION TO OTHER PAGES */}
      <section className="border-y border-[#e9e1da] bg-[#f0ebe5] py-20 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-6 md:px-12 lg:px-20">
          <div className="mb-12">
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#794650]">
              Explore Salon Triluna
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl">
              Semua yang kamu butuhkan,
              <br />
              <span className="italic text-[#794650]">
                dalam satu tempat.
              </span>
            </h2>
          </div>

          <div className="grid gap-0 border-y border-[#d9cbc1] md:grid-cols-2">
            {[
              {
                nomor: '01',
                judul: 'Layanan',
                deskripsi: 'Temukan berbagai pilihan perawatan dan harga.',
                href: '/layanan',
              },
              {
                nomor: '02',
                judul: 'Beauty Experts',
                deskripsi: 'Kenali staf yang siap memberikan perawatan.',
                href: '/staf',
              },
              {
                nomor: '03',
                judul: 'Galeri',
                deskripsi: 'Lihat suasana dan dokumentasi Salon Triluna.',
                href: '/galeri',
              },
              {
                nomor: '04',
                judul: 'Reservasi',
                deskripsi: 'Pilih layanan dan jadwalkan kunjunganmu.',
                href: '/reservasi',
              },
            ].map((item) => (
              <Link
                key={item.nomor}
                href={item.href}
                className="group flex items-center justify-between gap-5 border-b border-[#d9cbc1] px-2 py-8 transition hover:bg-[#e9e0d8] md:even:border-l md:even:pl-8 md:odd:pr-8"
              >
                <div className="flex items-start gap-5">
                  <span className="pt-1 font-serif text-sm italic text-[#a28d83]">
                    {item.nomor}
                  </span>
                  <div>
                    <h3 className="font-serif text-3xl text-[#292725] transition group-hover:text-[#794650]">
                      {item.judul}
                    </h3>
                    <p className="mt-2 text-xs leading-6 text-[#817873]">
                      {item.deskripsi}
                    </p>
                  </div>
                </div>

                <ArrowUpRight
                  size={20}
                  className="shrink-0 text-[#794650] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#292725] px-6 py-12 text-[#f8f5f1] md:px-12 lg:px-20">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-10 md:flex-row md:items-end">
          <div>
            <p className="font-serif text-3xl tracking-[0.08em]">
              TRILUNA
            </p>
            <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.3em] text-[#c7aaa2]">
              Beauty & Self Care
            </p>
            <p className="mt-5 max-w-xs text-xs leading-6 text-[#aaa19a]">
              Sebuah ruang untuk merawat diri, merasa nyaman,
              dan menemukan versi terbaik dirimu.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-7 gap-y-3 text-xs text-[#d0c7c1]">
            <Link href="/layanan" className="transition hover:text-white">
              Layanan
            </Link>
            <Link href="/staf" className="transition hover:text-white">
              Beauty Experts
            </Link>
            <Link href="/galeri" className="transition hover:text-white">
              Galeri
            </Link>
            <Link href="/reservasi" className="transition hover:text-white">
              Reservasi
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-[1400px] border-t border-white/10 pt-5">
          <p className="text-[10px] tracking-wide text-[#8f8781]">
            © {new Date().getFullYear()} Salon Triluna. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
