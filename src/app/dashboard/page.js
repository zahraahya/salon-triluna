'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import {
  Calendar,
  Clock,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { penggunaSaatIni } from '@/app/actions/auth';
import {
  reservasiSaya,
  batalkanReservasi,
} from '@/app/actions/reservasi';

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(angka);

const formatTanggal = (tanggal) => {
  if (!tanggal) return '-';

  return new Date(`${tanggal}T12:00:00`)
    .toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
};

function StatusBadge({ status }) {
  const statusMap = {
    menunggu: {
      label: 'Menunggu Konfirmasi',
      style: 'bg-amber-50 text-amber-700 border-amber-200',
      Icon: AlertCircle,
    },
    dikonfirmasi: {
      label: 'Dikonfirmasi',
      style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: CheckCircle2,
    },
    sedang_dikerjakan: {
      label: 'Sedang Dikerjakan',
      style: 'bg-blue-50 text-blue-700 border-blue-200',
      Icon: Clock,
    },
    selesai: {
      label: 'Selesai',
      style: 'bg-slate-50 text-slate-600 border-slate-200',
      Icon: CheckCircle2,
    },
    dibatalkan: {
      label: 'Dibatalkan',
      style: 'bg-red-50 text-red-600 border-red-200',
      Icon: XCircle,
    },
  };

  const item = statusMap[status] || {
    label: status || 'Tidak diketahui',
    style: 'bg-gray-50 text-gray-600 border-gray-200',
    Icon: AlertCircle,
  };

  const Icon = item.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${item.style}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {item.label}
    </span>
  );
}

export default function DashboardPelanggan() {
  const [reservasiList, setReservasiList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sedangBatal, setSedangBatal] = useState('');
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');
  const [akunSiap, setAkunSiap] = useState(false);
  const router = useRouter();

  const muatReservasi = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await reservasiSaya();
      setReservasiList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Gagal memuat reservasi:', err);
      setError('Gagal memuat riwayat reservasi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Halaman ini hanya untuk pelanggan yang sudah login.
  useEffect(() => {
    let aktif = true;

    penggunaSaatIni()
      .then((u) => {
        if (!aktif) return;
        if (!u) router.replace('/login');
        else if (u.jenis_akun !== 'pelanggan') router.replace('/');
        else setAkunSiap(true);
      })
      .catch(() => {
        if (aktif) router.replace('/login');
      });

    return () => {
      aktif = false;
    };
  }, [router]);

  // Reservasi baru dimuat setelah akunnya terbukti pelanggan.
  useEffect(() => {
    if (akunSiap) muatReservasi();
  }, [akunSiap, muatReservasi]);

  const handleCancelBooking = async (id) => {
    const konfirmasi = window.confirm(
      'Apakah kamu yakin ingin membatalkan reservasi ini?'
    );

    if (!konfirmasi) return;

    setSedangBatal(id);
    setError('');
    setPesan('');

    try {
      const hasil = await batalkanReservasi(id);

      if (!hasil.ok) {
        setError(hasil.error || 'Reservasi gagal dibatalkan.');
        return;
      }

      setPesan('Reservasi berhasil dibatalkan.');
      await muatReservasi();
    } catch (err) {
      console.error('Gagal membatalkan reservasi:', err);
      setError('Terjadi kesalahan saat membatalkan reservasi.');
    } finally {
      setSedangBatal('');
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <Navbar />

      <div className="mx-auto mt-8 max-w-4xl px-4">
        <div className="mb-8 flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-pink-100 text-pink-600">
              <User className="h-7 w-7" />
            </div>

            <div>
              <h1 className="text-xl font-bold text-gray-800">
                Akun Saya
              </h1>
              <p className="mt-1 text-xs text-gray-500">
                Kelola dan lihat riwayat reservasi kamu.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={muatReservasi}
            disabled={loading || !akunSiap}
            title="Muat ulang reservasi"
            className="rounded-xl border border-gray-200 p-2.5 text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {pesan && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {pesan}
          </div>
        )}

        <div className="mb-5 flex items-center justify-between">
          <h2 className="border-l-4 border-pink-500 pl-3 text-lg font-bold text-gray-800">
            Riwayat & Status Reservasi
          </h2>
          <span className="text-xs text-gray-500">
            {reservasiList.length} reservasi
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-500">
            <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-pink-500" />
            Memuat riwayat reservasi...
          </div>
        ) : reservasiList.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center shadow-sm">
            <Calendar className="mx-auto mb-3 h-10 w-10 text-pink-300" />
            <h3 className="font-semibold text-gray-800">
              Belum ada reservasi
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Reservasi yang kamu buat akan muncul di halaman ini.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-xl bg-pink-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600"
            >
              Buat Reservasi
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {reservasiList.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:shadow-md md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-lg font-bold text-gray-800">
                      {item.layanan}
                    </h3>
                    <StatusBadge status={item.status} />
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <User className="h-4 w-4 text-gray-400" />
                      Staf: <strong className="text-gray-700">{item.staf}</strong>
                    </span>

                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      {formatTanggal(item.tanggal)}
                    </span>

                    <span className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-gray-400" />
                      {item.jam_mulai}–{item.jam_selesai} WIB
                    </span>
                  </div>

                  <p className="pt-1 text-base font-extrabold text-pink-600">
                    {formatRupiah(item.total_biaya)}
                  </p>
                </div>

                {item.status === 'menunggu' && (
                  <button
                    type="button"
                    onClick={() => handleCancelBooking(item.id)}
                    disabled={sedangBatal === item.id}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    {sedangBatal === item.id
                      ? 'Membatalkan...'
                      : 'Batalkan Reservasi'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}