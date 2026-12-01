
import Link from "next/link";

const daftarStaf = [
  {
    nama: "Rina",
    posisi: "Hair Stylist",
    pengalaman: "5 Tahun Pengalaman",
    keahlian: ["Hair Cut", "Hair Styling", "Hair Treatment"],
    foto: "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=600&h=750&fit=crop",
    deskripsi:
      "Membantu menemukan gaya rambut yang sesuai dengan karakter dan kebutuhanmu.",
  },
  {
    nama: "Dewi",
    posisi: "Beauty Therapist",
    pengalaman: "4 Tahun Pengalaman",
    keahlian: ["Facial", "Skin Treatment", "Beauty Care"],
    foto: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&h=750&fit=crop",
    deskripsi:
      "Mengutamakan kenyamanan dan perawatan kulit dengan sentuhan yang personal.",
  },
  {
    nama: "Maya",
    posisi: "Nail Artist",
    pengalaman: "3 Tahun Pengalaman",
    keahlian: ["Manicure", "Pedicure", "Nail Art"],
    foto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&h=750&fit=crop",
    deskripsi:
      "Menghadirkan detail nail art yang cantik untuk melengkapi penampilanmu.",
  },
];

export default function StafPage() {
  return (
    <main className="min-h-screen bg-[#faf7f2] text-[#382521]">
      <section className="px-6 pb-16 pt-20 text-center md:pt-28">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#a16b61]">
          Our Professional Team
        </p>

        <h1 className="font-serif text-4xl leading-tight md:text-6xl">
          Tangan Terampil,
          <br />
          Sentuhan Personal.
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-[#806e66] md:text-base">
          Kenali tim profesional Salon Triluna yang siap menemani perjalanan
          perawatan dan kecantikanmu dengan pelayanan terbaik.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-10 flex flex-col gap-3 border-b border-[#e8ddd3] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#a16b61]">
              The People Behind Triluna
            </p>
            <h2 className="mt-2 font-serif text-3xl">Meet Our Beauty Experts</h2>
          </div>
          <p className="text-sm text-[#8b7970]">
            Profesional, ramah, dan berpengalaman.
          </p>
        </div>

        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-3">
          {daftarStaf.map((staf) => (
            <article
              key={staf.nama}
              className="group overflow-hidden rounded-2xl border border-[#eee4da] bg-white"
            >
              <div className="aspect-[4/4.5] overflow-hidden bg-[#eee5dc]">
                <img
                  src={staf.foto}
                  alt={`Foto ${staf.nama}`}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>

              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a16b61]">
                  {staf.posisi}
                </p>

                <h3 className="mt-2 font-serif text-2xl">{staf.nama}</h3>

                <p className="mt-1 text-xs text-[#9a8980]">
                  {staf.pengalaman}
                </p>

                <p className="mt-4 text-sm leading-6 text-[#806e66]">
                  {staf.deskripsi}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {staf.keahlian.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-[#f7f0e9] px-3 py-1.5 text-xs text-[#76564e]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 rounded-2xl bg-[#542e32] px-6 py-12 text-center text-white md:px-12">
          <p className="text-xs uppercase tracking-[0.25em] text-[#e7c5b8]">
            Your Beauty Journey
          </p>
          <h2 className="mt-3 font-serif text-3xl md:text-4xl">
            Siap untuk perawatan berikutnya?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#eadbd5]">
            Pilih layanan favoritmu dan nikmati pengalaman perawatan bersama
            tim Salon Triluna.
          </p>
          <Link
            href="/layanan"
            className="mt-7 inline-flex rounded-full bg-[#f7eee5] px-7 py-3 text-sm font-semibold text-[#542e32] transition hover:bg-white"
          >
            Lihat Layanan
          </Link>
        </div>
      </section>
    </main>
  );
}
