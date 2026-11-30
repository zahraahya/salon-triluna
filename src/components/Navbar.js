
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  X,
  UserRound,
  LogOut,
  ArrowUpRight,
} from 'lucide-react';
import { penggunaSaatIni, logout } from '@/app/actions/auth';

const navLinks = [
  { label: 'Beranda', href: '/' },
  { label: 'Layanan', href: '/layanan' },
  { label: 'Beauty Experts', href: '/staf' },
  { label: 'Galeri', href: '/galeri' },
  { label: 'Reservasi', href: '/reservasi' },
];

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [siap, setSiap] = useState(false);
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const router = useRouter();
  const pathname = usePathname();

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

  useEffect(() => {
    setMenuTerbuka(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setMenuTerbuka(false);
    router.push('/');
    router.refresh();
  };

  const namaDepan = user?.nama?.split(' ')[0] ?? '';
  const peran = user?.jenis_akun;

  const linkAktif = (href) => pathname === href;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e9e1da] bg-[#f8f5f1]/95 backdrop-blur-md">
      <nav className="mx-auto flex h-[76px] max-w-[1400px] items-center justify-between px-5 md:px-10 lg:px-16">
        {/* BRAND */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3"
          aria-label="Salon Triluna - Beranda"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#794650]/30 text-[#794650] transition-colors group-hover:bg-[#794650] group-hover:text-white">
            <span className="font-serif text-2xl leading-none">T</span>
          </span>

          <span className="flex flex-col">
            <span className="font-serif text-[23px] leading-none tracking-[0.04em] text-[#292725]">
              TRILUNA
            </span>
            <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.32em] text-[#927e76]">
              Beauty & Self Care
            </span>
          </span>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <div className="hidden items-center gap-7 lg:flex">
          {navLinks.map((item) => {
            const aktif = linkAktif(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={aktif ? 'page' : undefined}
                className={`group relative py-2 text-[12px] font-medium tracking-[0.08em] transition-colors ${
                  aktif
                    ? 'text-[#794650]'
                    : 'text-[#625b56] hover:text-[#794650]'
                }`}
              >
                {item.label}

                <span
                  className={`absolute bottom-0 left-0 h-px bg-[#794650] transition-all duration-300 ${
                    aktif ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </Link>
            );
          })}
        </div>

        {/* ACCOUNT DESKTOP */}
        <div className="hidden items-center gap-3 lg:flex">
          {!siap ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-[#eee7df]" />
          ) : user ? (
            <>
              {peran === 'admin' && (
                <Link
                  href="/admin/transaksi"
                  className="mr-2 text-[12px] font-semibold tracking-wide text-[#794650] transition hover:text-[#603640]"
                >
                  Dashboard Admin
                </Link>
              )}

              {peran === 'pelanggan' ? (
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 border border-[#ded2ca] px-4 py-2.5 text-[12px] font-semibold tracking-wide text-[#794650] transition hover:border-[#794650] hover:bg-[#794650] hover:text-white"
                >
                  <UserRound size={14} strokeWidth={1.7} />
                  {namaDepan}
                </Link>
              ) : (
                <span className="flex items-center gap-2 text-[12px] font-medium text-[#625b56]">
                  <UserRound size={15} strokeWidth={1.7} />
                  {namaDepan}
                </span>
              )}

              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                aria-label="Keluar dari akun"
                className="flex h-9 w-9 items-center justify-center text-[#897c74] transition hover:bg-[#eee7df] hover:text-[#794650]"
              >
                <LogOut size={16} strokeWidth={1.7} />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-2 text-[12px] font-semibold tracking-wide text-[#625b56] transition hover:text-[#794650]"
              >
                Masuk
              </Link>

              <Link
                href="/register"
                className="group flex items-center gap-2 bg-[#794650] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#603640]"
              >
                Daftar
                <ArrowUpRight
                  size={14}
                  className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>
            </>
          )}
        </div>

        {/* MOBILE BUTTON */}
        <button
          type="button"
          onClick={() => setMenuTerbuka(!menuTerbuka)}
          aria-label={menuTerbuka ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={menuTerbuka}
          className="flex h-10 w-10 items-center justify-center text-[#794650] transition hover:bg-[#eee7df] lg:hidden"
        >
          {menuTerbuka ? <X size={23} /> : <Menu size={23} />}
        </button>
      </nav>

      {/* MOBILE NAVIGATION */}
      <div
        className={`overflow-hidden border-t border-[#e9e1da] bg-[#f8f5f1] transition-all duration-300 lg:hidden ${
          menuTerbuka
            ? 'max-h-[600px] opacity-100'
            : 'max-h-0 border-t-transparent opacity-0'
        }`}
      >
        <div className="px-6 pb-6 pt-3">
          <div className="flex flex-col">
            {navLinks.map((item, index) => {
              const aktif = linkAktif(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={aktif ? 'page' : undefined}
                  className={`flex items-center justify-between border-b border-[#e9e1da] py-4 text-sm transition ${
                    aktif
                      ? 'font-semibold text-[#794650]'
                      : 'text-[#49413d] hover:text-[#794650]'
                  }`}
                >
                  <span>
                    <span className="mr-4 font-serif text-xs text-[#b59d91]">
                      0{index + 1}
                    </span>
                    {item.label}
                  </span>

                  <ArrowUpRight size={15} className="text-[#a28d83]" />
                </Link>
              );
            })}
          </div>

          <div className="mt-5">
            {!siap ? null : user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-sm text-[#625b56]">
                  <UserRound size={17} />
                  <span className="truncate">{user.nama}</span>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {peran === 'admin' ? (
                    <Link
                      href="/admin/transaksi"
                      className="text-xs font-semibold text-[#794650]"
                    >
                      Admin
                    </Link>
                  ) : (
                    <Link
                      href="/dashboard"
                      className="text-xs font-semibold text-[#794650]"
                    >
                      Dashboard
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-1 text-xs text-[#897c74] hover:text-[#794650]"
                  >
                    <LogOut size={15} />
                    Keluar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-3">
                <Link
                  href="/login"
                  className="flex-1 border border-[#794650] py-3 text-center text-xs font-semibold uppercase tracking-wider text-[#794650]"
                >
                  Masuk
                </Link>

                <Link
                  href="/register"
                  className="flex-1 bg-[#794650] py-3 text-center text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#603640]"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
