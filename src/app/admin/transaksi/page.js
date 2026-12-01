
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Filter, CheckCircle, Wallet, RefreshCw,
  X, DollarSign, Receipt, ChevronLeft, ChevronRight,
  Sparkles, Pencil,
} from 'lucide-react';

import { penggunaSaatIni } from '@/app/actions/auth';
import {
  semuaReservasi,
  konfirmasiReservasi,
  catatPembayaran,
  rekapTransaksi,
} from '@/app/actions/admin';

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka || 0));

const STATUS_LABEL = {
  menunggu: {
    label: 'Menunggu',
    style: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  dikonfirmasi: {
    label: 'Dikonfirmasi',
    style: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  sedang_dikerjakan: {
    label: 'Sedang Dikerjakan',
    style: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  selesai: {
    label: 'Selesai',
    style: 'bg-stone-100 text-stone-700 border-stone-200',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    style: 'bg-red-50 text-red-700 border-red-200',
  },
};

const hariIniWIB = () =>
  new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Jakarta',
  });

const awalBulanWIB = () => `${hariIniWIB().slice(0, 7)}-01`;

const DATA_KOSONG = {
  total: 0,
  halaman: 1,
  total_halaman: 1,
  items: [],
};

const inputClass =
  'w-full rounded-xl border border-[#e8ded5] bg-[#fffdfa] px-3 py-2.5 text-sm text-[#49332f] outline-none transition focus:border-[#783d48] focus:ring-2 focus:ring-[#783d48]/10';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#783d48] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#63313b] disabled:cursor-not-allowed disabled:opacity-50';

export default function AdminTransaksiPage() {
  const router = useRouter();

  const [akunSiap, setAkunSiap] = useState(false);
  const [kata, setKata] = useState('');
  const [kataAktif, setKataAktif] = useState('');
  const [status, setStatus] = useState('semua');
  const [halaman, setHalaman] = useState(1);
  const [data, setData] = useState(DATA_KOSONG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');
  const [sedangKonfirmasi, setSedangKonfirmasi] = useState('');

  const [bayar, setBayar] = useState(null);
  const [errorBayar, setErrorBayar] = useState('');
  const [sedangBayar, setSedangBayar] = useState(false);

  const [dari, setDari] = useState(awalBulanWIB());
  const [sampai, setSampai] = useState(hariIniWIB());
  const [rekap, setRekap] = useState(null);
  const [errorRekap, setErrorRekap] = useState('');
  const [sedangRekap, setSedangRekap] = useState(false);

  useEffect(() => {
    let aktif = true;

    penggunaSaatIni()
      .then((u) => {
        if (!aktif) return;

        if (!u) router.replace('/login');
        else if (u.jenis_akun !== 'admin') router.replace('/');
        else setAkunSiap(true);
      })
      .catch(() => {
        if (aktif) router.replace('/login');
      });

    return () => {
      aktif = false;
    };
  }, [router]);

  useEffect(() => {
    const t = setTimeout(() => {
      setKataAktif(kata.trim());
      setHalaman(1);
    }, 350);

    return () => clearTimeout(t);
  }, [kata]);

  const muat = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const hasil = await semuaReservasi({
        kata: kataAktif || undefined,
        status: status === 'semua' ? undefined : status,
        halaman,
      });

      if (!hasil.ok) {
        setError(hasil.error || 'Data gagal dimuat.');
        setData(DATA_KOSONG);
        return;
      }

      setData(hasil.data);
    } catch (err) {
      console.error('Gagal memuat reservasi:', err);
      setError('Data gagal dimuat. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [kataAktif, status, halaman]);

  useEffect(() => {
    if (akunSiap) muat();
  }, [akunSiap, muat]);

  const handleKonfirmasi = async (id) => {
    setSedangKonfirmasi(id);
    setError('');
    setPesan('');

    try {
      const hasil = await konfirmasiReservasi(id);

      if (!hasil.ok) {
        setError(hasil.error || 'Reservasi gagal dikonfirmasi.');
        return;
      }

      setPesan('Reservasi berhasil dikonfirmasi.');
      await muat();
    } catch (err) {
      console.error('Gagal konfirmasi:', err);
      setError('Terjadi kesalahan saat mengonfirmasi reservasi.');
    } finally {
      setSedangKonfirmasi('');
    }
  };

  const bukaModalBayar = (item) => {
    setErrorBayar('');
    setBayar({
      item,
      metode: 'transfer',
      jumlah: String(
        Math.max(item.total_biaya - item.terbayar, 0)
      ),
    });
  };

  const handleBayar = async (e) => {
    e.preventDefault();
    if (!bayar) return;

    setErrorBayar('');
    setSedangBayar(true);

    try {
      const hasil = await catatPembayaran({
        reservasi_id: bayar.item.id,
        jumlah: Number(bayar.jumlah),
        metode: 'transfer',
      });

      if (!hasil.ok) {
        setErrorBayar(
          hasil.error || 'Pembayaran gagal dicatat.'
        );
        return;
      }

      setBayar(null);
      setPesan('Pembayaran berhasil dicatat.');
      await muat();
    } catch (err) {
      console.error('Gagal mencatat pembayaran:', err);
      setErrorBayar('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setSedangBayar(false);
    }
  };

  const handleRekap = async (e) => {
    e.preventDefault();
    setErrorRekap('');
    setSedangRekap(true);

    try {
      const hasil = await rekapTransaksi({ dari, sampai });

      if (!hasil.ok) {
        setErrorRekap(
          hasil.error || 'Rekap gagal dihitung.'
        );
        setRekap(null);
        return;
      }

      setRekap(hasil.data);
    } catch (err) {
      console.error('Gagal menghitung rekap:', err);
      setErrorRekap('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setSedangRekap(false);
    }
  };

  if (!akunSiap) {
    return (
      <main className="min-h-screen bg-[#f8f4ee]">
        <p className="mt-16 text-center text-sm text-[#806d65]">
          Memeriksa akun...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f4ee] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* HEADER DASHBOARD */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#9a7770]">
              <Sparkles className="h-3.5 w-3.5" />
              Salon Triluna
            </div>

            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#432c2b] sm:text-4xl">
              Dashboard Admin
            </h1>

            <p className="mt-2 text-sm text-[#88766e]">
              Kelola reservasi, pembayaran, dan rekap pendapatan salon.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => router.push('/admin/layanan')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#783d48] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#63313b]"
            >
              <Pencil className="h-4 w-4" />
              Kelola Layanan
            </button>

            <button
              type="button"
              onClick={muat}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e8ded5] bg-[#fffdfa] px-4 py-2.5 text-sm font-medium text-[#65464a] transition hover:bg-[#f4ebe5] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Muat ulang
            </button>
          </div>
        </div>

        {/* REKAP PENDAPATAN */}
        <section className="mb-6 rounded-2xl border border-[#e9ded5] bg-[#fffdfa] p-5 shadow-[0_8px_30px_rgba(75,48,39,0.04)] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-[#f4e9e5] p-2.5 text-[#783d48]">
              <Receipt className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-serif text-xl font-semibold text-[#49312f]">
                Rekap Pendapatan
              </h2>
              <p className="text-xs text-[#958078]">
                Lihat transaksi lunas berdasarkan periode.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleRekap}
            className="flex flex-col gap-4 lg:flex-row lg:items-end"
          >
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-semibold text-[#765e56]">
                Dari tanggal
              </label>
              <input
                type="date"
                value={dari}
                onChange={(e) => setDari(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-semibold text-[#765e56]">
                Sampai tanggal
              </label>
              <input
                type="date"
                value={sampai}
                onChange={(e) => setSampai(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={sedangRekap}
              className={buttonClass}
            >
              <DollarSign className="h-4 w-4" />
              {sedangRekap ? 'Menghitung...' : 'Hitung Rekap'}
            </button>
          </form>

          {rekap && (
            <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-[#f7f0e9] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs text-[#88766e]">
                  Total pendapatan
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#783d48]">
                  {formatRupiah(rekap.total_pendapatan)}
                </p>
              </div>

              <p className="text-sm text-[#765e56]">
                {rekap.jumlah_transaksi} transaksi lunas
              </p>
            </div>
          )}

          {errorRekap && (
            <p className="mt-3 text-sm text-red-600">
              {errorRekap}
            </p>
          )}
        </section>

        {/* PENCARIAN DAN FILTER */}
        <section className="mb-6 rounded-2xl border border-[#e9ded5] bg-[#fffdfa] p-4 shadow-[0_8px_30px_rgba(75,48,39,0.04)] sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18e84]" />

              <input
                type="text"
                placeholder="Cari nama pelanggan, layanan, atau staf..."
                value={kata}
                onChange={(e) => setKata(e.target.value)}
                className={`${inputClass} pl-10`}
              />
            </div>

            <div className="relative md:w-56">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18e84]" />

              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setHalaman(1);
                }}
                className={`${inputClass} pl-10`}
              >
                <option value="semua">Semua Status</option>
                <option value="menunggu">Menunggu</option>
                <option value="dikonfirmasi">Dikonfirmasi</option>
                <option value="sedang_dikerjakan">Sedang Dikerjakan</option>
                <option value="selesai">Selesai</option>
                <option value="dibatalkan">Dibatalkan</option>
              </select>
            </div>
          </div>
        </section>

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
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {pesan}
          </div>
        )}

        {/* DAFTAR RESERVASI */}
        <section className="overflow-hidden rounded-2xl border border-[#e9ded5] bg-[#fffdfa] shadow-[0_8px_30px_rgba(75,48,39,0.04)]">
          <div className="flex flex-col justify-between gap-1 border-b border-[#eee5dd] px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#49312f]">
                Daftar Reservasi
              </h2>
              <p className="mt-1 text-xs text-[#958078]">
                Kelola jadwal dan pembayaran pelanggan.
              </p>
            </div>

            <span className="text-xs font-medium text-[#88766e]">
              {data.total} reservasi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-[#eee5dd] bg-[#f8f3ed] text-[11px] uppercase tracking-wider text-[#846e64]">
                <tr>
                  <th className="px-5 py-4 font-semibold">Pelanggan</th>
                  <th className="px-5 py-4 font-semibold">Layanan & Stylist</th>
                  <th className="px-5 py-4 font-semibold">Jadwal</th>
                  <th className="px-5 py-4 font-semibold">Pembayaran</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-center font-semibold">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0e8e1]">
                {loading && data.items.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-[#958078]">
                      Memuat data reservasi...
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-[#958078]">
                      Tidak ada reservasi yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  data.items.map((item) => {
                    const st = STATUS_LABEL[item.status] || {
                      label: item.status,
                      style: 'bg-stone-100 text-stone-700 border-stone-200',
                    };

                    return (
                      <tr
                        key={item.id}
                        className="transition hover:bg-[#fcf8f3]"
                      >
                        <td className="px-5 py-4">
                          <span className="block font-semibold text-[#49312f]">
                            {item.pelanggan}
                          </span>
                          <span className="text-[11px] text-[#a18e84]">
                            #{item.id.slice(0, 8)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="block font-medium text-[#57413b]">
                            {item.layanan}
                          </span>
                          <span className="mt-1 block text-xs text-[#98636a]">
                            Stylist: {item.staf}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="block text-[#57413b]">
                            {item.tanggal}
                          </span>
                          <span className="text-xs text-[#a18e84]">
                            {item.jam_mulai}–{item.jam_selesai} WIB
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="block font-semibold text-[#49312f]">
                            {formatRupiah(item.total_biaya)}
                          </span>
                          <span
                            className={`mt-1 block text-xs ${
                              item.lunas
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {item.lunas
                              ? 'Lunas'
                              : item.terbayar > 0
                                ? `Dibayar ${formatRupiah(item.terbayar)}`
                                : 'Belum dibayar'}
                            {item.metode ? ` • ${item.metode}` : ''}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold ${st.style}`}
                          >
                            {st.label}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            {item.status === 'menunggu' && (
                              <button
                                type="button"
                                onClick={() => handleKonfirmasi(item.id)}
                                disabled={sedangKonfirmasi === item.id}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#eaf3eb] px-2.5 py-2 text-xs font-semibold text-[#356b49] transition hover:bg-[#dcebdd] disabled:opacity-50"
                              >
                                <CheckCircle className="h-3.5 w-3.5" />
                                {sedangKonfirmasi === item.id
                                  ? 'Memproses'
                                  : 'Konfirmasi'}
                              </button>
                            )}

                            {item.status !== 'dibatalkan' && !item.lunas && (
                              <button
                                type="button"
                                onClick={() => bukaModalBayar(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#f4e9e5] px-2.5 py-2 text-xs font-semibold text-[#783d48] transition hover:bg-[#ead8d2]"
                              >
                                <Wallet className="h-3.5 w-3.5" />
                                Catat Bayar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col justify-between gap-3 border-t border-[#eee5dd] px-5 py-4 text-xs text-[#88766e] sm:flex-row sm:items-center">
            <span>
              Menampilkan halaman {data.halaman} dari {data.total_halaman}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHalaman((h) => Math.max(1, h - 1))}
                disabled={halaman <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e8ded5] px-3 py-2 font-medium transition hover:bg-[#f7f0e9] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </button>

              <button
                type="button"
                onClick={() =>
                  setHalaman((h) =>
                    Math.min(data.total_halaman, h + 1)
                  )
                }
                disabled={halaman >= data.total_halaman || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e8ded5] px-3 py-2 font-medium transition hover:bg-[#f7f0e9] disabled:opacity-40"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* MODAL PEMBAYARAN */}
      {bayar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2e1d1c]/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleBayar}
            className="relative w-full max-w-md rounded-2xl border border-[#e9ded5] bg-[#fffdfa] p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setBayar(null)}
              aria-label="Tutup"
              className="absolute right-5 top-5 rounded-full p-1 text-[#9a8980] transition hover:bg-[#f4ebe5] hover:text-[#49312f]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-[#f4e9e5] p-3 text-[#783d48]">
                <Wallet className="h-5 w-5" />
              </div>

              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#49312f]">
                  Catat Pembayaran
                </h3>
                <p className="text-xs text-[#958078]">
                  Konfirmasi pembayaran pelanggan.
                </p>
              </div>
            </div>

            <div className="mb-5 rounded-xl bg-[#f8f3ed] p-4">
              <p className="font-semibold text-[#49312f]">
                {bayar.item.pelanggan}
              </p>
              <p className="mt-1 text-xs text-[#88766e]">
                {bayar.item.layanan}
              </p>

              <div className="mt-3 flex justify-between border-t border-[#e9ded5] pt-3 text-sm">
                <span className="text-[#88766e]">
                  Total reservasi
                </span>
                <strong className="text-[#783d48]">
                  {formatRupiah(bayar.item.total_biaya)}
                </strong>
              </div>
            </div>

            <label className="mb-1.5 block text-xs font-semibold text-[#765e56]">
              Metode pembayaran
            </label>

            <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#e8ded5] bg-[#fffdfa] p-3">
              <Wallet className="h-5 w-5 text-[#783d48]" />
              <div>
                <p className="text-sm font-semibold text-[#49312f]">
                  Transfer Bank
                </p>
                <p className="text-xs text-[#958078]">
                  Pembayaran melalui transfer.
                </p>
              </div>
            </div>

            <label className="mb-1.5 block text-xs font-semibold text-[#765e56]">
              Jumlah pembayaran (Rp)
            </label>

            <input
              type="number"
              min="1"
              step="1"
              value={bayar.jumlah}
              onChange={(e) =>
                setBayar({ ...bayar, jumlah: e.target.value })
              }
              required
              className={`${inputClass} mb-4`}
            />

            {errorBayar && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {errorBayar}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setBayar(null)}
                className="flex-1 rounded-xl border border-[#e8ded5] px-4 py-2.5 text-sm font-semibold text-[#765e56] transition hover:bg-[#f7f0e9]"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={sedangBayar}
                className={`${buttonClass} flex-1`}
              >
                {sedangBayar ? 'Menyimpan...' : 'Simpan Pembayaran'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
