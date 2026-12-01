
'use client';

import { Check, UserRound } from 'lucide-react';

export default function StaffCard({
  staf,
  isSelected = false,
  onSelect,
}) {
  if (!staf) return null;

  const daftarKeahlian = Array.isArray(staf.keahlian)
    ? staf.keahlian.join(', ')
    : typeof staf.keahlian === 'string'
      ? staf.keahlian
      : 'Staf profesional';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(staf)}
      aria-pressed={isSelected}
      className={`w-full rounded-xl border p-4 text-left transition duration-200 hover:-translate-y-1 hover:shadow-md ${
        isSelected
          ? 'border-pink-500 bg-pink-50 ring-2 ring-pink-200'
          : 'border-gray-200 bg-white hover:border-pink-300'
      }`}
    >
      <div className="flex items-center gap-4">
        {/* Foto staf */}
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-pink-100 bg-pink-100 text-pink-500">
          {staf.foto_url ? (
            <img
              src={staf.foto_url}
              alt={`Foto ${staf.nama || 'staf salon'}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <UserRound size={30} />
          )}
        </div>

        {/* Informasi staf */}
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-bold text-gray-800">
            {staf.nama || 'Staf Salon'}
          </h4>

          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            Keahlian:
          </p>

          <p className="text-sm text-gray-600">
            {daftarKeahlian}
          </p>
        </div>

        {/* Status pilihan */}
        <div className="shrink-0">
          {isSelected ? (
            <span className="flex items-center gap-1 rounded-full bg-pink-100 px-3 py-1.5 text-xs font-bold text-pink-600">
              <Check size={14} />
              Dipilih
            </span>
          ) : (
            <span className="text-xs font-medium text-gray-400">
              Pilih
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
