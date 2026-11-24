
'use client';

export default function StaffCard({ staf, isSelected = false, onSelect }) {
  const daftarKeahlian = Array.isArray(staf?.keahlian)
    ? staf.keahlian.join(', ')
    : typeof staf?.keahlian === 'string'
      ? staf.keahlian
      : 'Staf profesional';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(staf)}
      className={`w-full rounded-xl border p-4 text-left transition hover:-translate-y-1 hover:shadow-md ${
        isSelected
          ? 'border-pink-500 bg-pink-50 ring-2 ring-pink-200'
          : 'border-gray-200 bg-white hover:border-pink-300'
      }`}
    >
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-pink-100 text-xl font-bold text-pink-600">
          {staf?.foto_url ? (
            <img
              src={staf.foto_url}
              alt={staf.nama || 'Foto staf'}
              className="h-full w-full object-cover"
            />
          ) : (
            (staf?.nama || 'S').charAt(0).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-gray-800">
            {staf?.nama || 'Staf Salon'}
          </h4>

          <p className="mt-0.5 text-xs text-gray-500">
            {daftarKeahlian}
          </p>
        </div>

        {isSelected && (
          <span className="shrink-0 text-sm font-semibold text-pink-600">
            ✓ Dipilih
          </span>
        )}
      </div>
    </button>
  );
}
