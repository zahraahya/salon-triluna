"use client";
import { createContext, useContext, useState, ReactNode } from "react";

export type ItemKeranjang = {
  layananId: string;
  nama: string;
  varianId: string;
  varianLabel: string;
  harga: number;
  durasi: number;
};

type CartValue = {
  items: ItemKeranjang[];
  tambah: (item: ItemKeranjang) => void;
  hapus: (layananId: string) => void;
  kosongkan: () => void;
  totalHarga: number;
  totalDurasi: number;
};

const CartCtx = createContext<CartValue | null>(null);

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart harus dipakai di dalam CartProvider");
  return ctx;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemKeranjang[]>([]);

  const tambah = (item: ItemKeranjang) =>
    setItems((prev) => [...prev.filter((x) => x.layananId !== item.layananId), item]);
  const hapus = (id: string) => setItems((prev) => prev.filter((x) => x.layananId !== id));
  const kosongkan = () => setItems([]);

  const totalHarga = items.reduce((s, i) => s + i.harga, 0);
  const totalDurasi = items.reduce((s, i) => s + i.durasi, 0);

  return (
    <CartCtx.Provider value={{ items, tambah, hapus, kosongkan, totalHarga, totalDurasi }}>
      {children}
    </CartCtx.Provider>
  );
}