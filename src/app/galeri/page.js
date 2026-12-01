
const fotoGaleri = [
  {
    foto: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800",
    judul: "Hair Treatment",
    kategori: "Hair Care",
  },
  {
    foto: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800",
    judul: "Nail Art",
    kategori: "Nail Care",
  },
  {
    foto: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800",
    judul: "Facial Treatment",
    kategori: "Skin Care",
  },
  {
    foto: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800",
    judul: "Hair Styling",
    kategori: "Hair Care",
  },
  {
    foto: "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=800",
    judul: "Beauty Session",
    kategori: "Beauty Care",
  },
  {
    foto: "https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=800",
    judul: "Salon Experience",
    kategori: "Our Salon",
  },
];

export default function GaleriPage() {
  return (
    <main className="min-h-screen bg-[#faf7f2] text-[#382521]">
      <section className="px-6 pb-16 pt-20 text-center md:pt-28">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#a16b61]">
          Our Gallery
        </p>

        <h1 className="mt-4 font-serif text-4xl md:text-6xl">
          Beauty in Every Detail
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-[#806e66]">
          Lihat berbagai momen perawatan dan hasil sentuhan kecantikan
          bersama Salon Triluna.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-8 border-b border-[#e8ddd3] pb-5">
          <p className="text-xs uppercase tracking-[0.25em] text-[#a16b61]">
            Moments at Triluna
          </p>
          <h2 className="mt-2 font-serif text-3xl">Galeri Kami</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {fotoGaleri.map((item, index) => (
            <article
              key={index}
              className="group overflow-hidden rounded-2xl border border-[#eee4da] bg-white"
            >
              <div className="aspect-[4/5] overflow-hidden bg-[#eee5dc]">
                <img
                  src={item.foto}
                  alt={item.judul}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>

              <div className="p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[#a16b61]">
                  {item.kategori}
                </p>
                <h3 className="mt-2 font-serif text-xl">{item.judul}</h3>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
