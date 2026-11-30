
import { Clock3, Check, Plus, ArrowUpRight } from 'lucide-react';

const formatRupiah = (angka) =>
  Number(angka || 0).toLocaleString('id-ID');

export default function ServiceCard({
  layanan,
  onSelect,
  isSelected = false,
}) {
  if (!layanan) return null;

  return (
    <article
      className={`group flex h-full flex-col border bg-[#fffdfa] transition-all duration-300 ${
        isSelected
          ? 'border-[#794650] ring-1 ring-[#794650]/20'
          : 'border-[#e9e1da] hover:border-[#c9aaa2]'
      }`}
    >
      {/* FOTO LAYANAN */}
      <div className="relative overflow-hidden bg-[#e8ddd3]">
        {layanan.foto_url ? (
          <img
            src={layanan.foto_url}
            alt={`Foto layanan ${layanan.nama}`}
            className="h-56 w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-56 w-full items-center justify-center">
            <span className="font-serif text-6xl italic text-[#b9988e]">
              T.
            </span>
          </div>
        )}

        {layanan.kategori && (
          <span className="absolute left-4 top-4 bg-[#f8f5f1]/95 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#794650]">
            {layanan.kategori}
          </span>
        )}

        {isSelected && (
          <span className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#794650] text-white">
            <Check size={16} />
          </span>
        )}
      </div>

      {/* INFORMASI LAYANAN */}
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <h3 className="font-serif text-2xl leading-snug text-[#292725] transition-colors group-hover:text-[#794650]">
            {layanan.nama}
          </h3>

          <p className="mt-3 min-h-[48px] text-xs leading-6 text-[#817873]">
            {layanan.deskripsi || 'Informasi layanan belum tersedia.'}
          </p>
        </div>

        {/* HARGA DAN DURASI */}
        <div className="mt-6 border-t border-[#e9e1da] pt-4">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#817873]">
              <Clock3 size={15} className="text-[#a28d83]" />
              <span>{layanan.durasi_menit || 0} menit</span>
            </div>

            <p className="font-serif text-xl text-[#794650]">
              Rp {formatRupiah(layanan.harga)}
            </p>
          </div>

          {/* BUTTON */}
          <button
            type="button"
            onClick={() => onSelect?.(layanan)}
            aria-pressed={isSelected}
            className={`flex w-full items-center justify-between px-5 py-3.5 text-[10px] font-semibold uppercase tracking-[0.15em] transition ${
              isSelected
                ? 'border border-[#794650] bg-[#794650] text-white hover:bg-[#603640]'
                : 'border border-[#794650] bg-transparent text-[#794650] hover:bg-[#794650] hover:text-white'
            }`}
          >
            <span>
              {isSelected ? 'Batalkan Pilihan' : 'Pilih Layanan'}
            </span>

            {isSelected ? (
              <Check size={16} />
            ) : (
              <Plus size={16} />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
