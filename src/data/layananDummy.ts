export type Varian = { id: string; label: string; harga: number };

export type Layanan = {
  id: string;
  nama: string;
  kategori: string;
  gambar: string;
  deskripsiSingkat: string;
  deskripsiDetail: string;
  durasi: number; // menit
  varian: Varian[];
};

export const layananDummy: Layanan[] = [
  {
    id: "haircut",
    nama: "Haircut & Styling",
    kategori: "Rambut",
    gambar: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600",
    deskripsiSingkat: "Potong rambut sesuai bentuk wajah dan gaya favoritmu.",
    deskripsiDetail:
      "Mencakup konsultasi gaya, keramas, potong, dan styling akhir. Stylist akan menyesuaikan model dengan bentuk wajah dan jenis rambutmu. Cocok untuk perawatan rutin atau perubahan penampilan.",
    durasi: 45,
    varian: [
      { id: "haircut-s", label: "Rambut pendek", harga: 60000 },
      { id: "haircut-m", label: "Rambut sedang", harga: 80000 },
      { id: "haircut-l", label: "Rambut panjang", harga: 100000 },
    ],
  },
  {
    id: "coloring",
    nama: "Hair Coloring",
    kategori: "Rambut",
    gambar: "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=600",
    deskripsiSingkat: "Pewarnaan rambut penuh atau balayage.",
    deskripsiDetail:
      "Termasuk konsultasi warna, proses pewarnaan, dan treatment penutup agar warna awet dan rambut tetap sehat. Harga menyesuaikan panjang rambut dan teknik yang dipilih.",
    durasi: 120,
    varian: [
      { id: "color-s", label: "Pendek", harga: 250000 },
      { id: "color-m", label: "Sedang", harga: 350000 },
      { id: "color-l", label: "Panjang", harga: 450000 },
    ],
  },
  {
    id: "nail",
    nama: "Gel Manicure",
    kategori: "Kuku",
    gambar: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=600",
    deskripsiSingkat: "Perawatan kuku dengan cat gel tahan lama.",
    deskripsiDetail:
      "Meliputi pembersihan, pembentukan kuku, perawatan kutikula, dan pengecatan gel. Hasil tahan sekitar 2–3 minggu.",
    durasi: 60,
    varian: [
      { id: "nail-basic", label: "Polos", harga: 90000 },
      { id: "nail-art", label: "Dengan nail art", harga: 150000 },
    ],
  },
];