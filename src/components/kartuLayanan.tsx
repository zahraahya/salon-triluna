"use client";
import { useState } from "react";
import { Layanan } from "@/data/layananDummy";
import { useCart } from "@/context/CartContext";

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export default function KartuLayanan({ layanan }: { layanan: Layanan }) {
  const { items, tambah, hapus } = useCart();
  const [varianId, setVarianId] = useState(layanan.varian[0].id);
  const sudahDipilih = items.some((i) => i.layananId === layanan.id);

  const handleTambah = () => {
    const v = layanan.varian.find((x) => x.id === varianId)!;
    tambah({
      layananId: layanan.id,
      nama: layanan.nama,
      varianId: v.id,
      varianLabel: v.label,
      harga: v.harga,
      durasi: layanan.durasi,
    });
  };

  return (
    <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <img src={layanan.gambar} alt={layanan.nama} className="h-48 w-full object-cover" />
      <div className="space-y-3 p-5">
        <span className="text-xs font-medium uppercase text-pink-600">{layanan.kategori}</span>
        <h3 className="text-lg font-semibold">{layanan.nama}</h3>
        <p className="text-sm text-gray-600">{layanan.deskripsiDetail}</p>
        <p className="text-xs text-gray-500">Durasi ± {layanan.durasi} menit</p>

        <div className="space-y-1">
          {layanan.varian.map((v) => (
            <label key={v.id} className="flex cursor-pointer justify-between text-sm">
              <span>
                <input       
                  type="radio"
                  name={`varian-${layanan.id}`}
                  checked={varianId === v.id}
                  onChange={() => setVarianId(v.id)}
                  className="mr-2"
                />
                {v.label}
              </span>
              <span className="font-medium">{rupiah(v.harga)}</span>
            </label>
          ))}
        </div>

        {sudahDipilih ? (
          <button onClick={() => hapus(layanan.id)}
            className="w-full rounded-lg border border-red-300 py-2 text-sm text-red-600">
            Hapus dari keranjang
          </button>
        ) : (
          <button onClick={handleTambah}
            className="w-full rounded-lg bg-pink-600 py-2 text-sm font-medium text-white hover:bg-pink-700">
            + Tambah ke keranjang
          </button>
        )}
      </div>
    </div>
  );
}