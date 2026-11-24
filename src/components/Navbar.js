'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, User, Scissors, Image as GalleryIcon, LogOut } from 'lucide-react';
import { penggunaSaatIni, logout } from '@/app/actions/auth';

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [siap, setSiap] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let aktif = true;
    penggunaSaatIni()
      .then((u) => {
        if (aktif) setUser(u);
      })
      .catch(() => {})
      .finally(() => {
        if (aktif) setSiap(true);
      });
    return () => {
      aktif = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setUser(null);
    router.push('/');
    router.refresh();
  };

  const namaDepan = user?.nama?.split(' ')[0] ?? '';
  const peran = user?.jenis_akun;

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <Scissors className="h-6 w-6 text-pink-500" />
            <span className="font-bold text-xl text-gray-800 tracking-wide">
              BeautySalon
            </span>
          </Link>

          {/* Navigasi Links */}
          <div className="flex space-x-6 text-sm font-medium text-gray-600">
            <a href="/#layanan" className="hover:text-pink-500 transition">Layanan</a>
            <a href="/#staf" className="hover:text-pink-500 transition">Staf</a>
            <a href="/#galeri" className="hover:text-pink-500 transition flex items-center gap-1">
              <GalleryIcon className="w-4 h-4" /> Galeri
            </a>
            <a href="/#reservasi" className="hover:text-pink-500 transition flex items-center gap-1">
              <Calendar className="w-4 h-4" /> Reservasi
            </a>
          </div>

          {/* Area akun */}
          <div className="flex items-center gap-2 min-w-[120px] justify-end">
            {!siap ? null : user ? (
              <>
                {peran === 'admin' && (
                  <Link
                    href="/admin/transaksi"
                    className="text-sm font-medium text-gray-600 hover:text-pink-500 transition px-2"
                  >
                    Admin
                  </Link>
                )}

                {peran === 'pelanggan' ? (
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2 bg-pink-50 text-pink-600 px-4 py-2 rounded-full font-medium text-sm hover:bg-pink-600 hover:text-white transition"
                  >
                    <User className="w-4 h-4" /> {namaDepan}
                  </Link>
                ) : (
                  <span className="flex items-center gap-2 bg-gray-50 text-gray-600 px-4 py-2 rounded-full font-medium text-sm">
                    <User className="w-4 h-4" /> {namaDepan}
                  </span>
                )}

                <button
                  onClick={handleLogout}
                  title="Keluar"
                  className="p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-pink-600 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-gray-600 hover:text-pink-500 transition px-2"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="bg-pink-500 text-white px-4 py-2 rounded-full font-medium text-sm hover:bg-pink-600 transition"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}