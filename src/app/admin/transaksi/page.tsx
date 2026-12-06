'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import {
  Search,
  Filter,
  CheckCircle,
  Wallet,
  RefreshCw,
  X,
  DollarSign,
} from 'lucide-react';
import { penggunaSaatIni } from '@/app/actions/auth';
import {
  semuaReservasi,
  konfirmasiReservasi,
  catatPembayaran,
  rekapTransaksi,
} from '@/app/actions/admin';

const formatRupiah = (angka: number | string | null | undefined) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka || 0));

const STATUS_LABEL: Record<string, { label: string; style: string }> = {
  menunggu: {
    label: 'Menunggu',
    style: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  dikonfirmasi: {
    label: 'Dikonfirmasi',
    style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  sedang_dikerjakan: {
    label: 'Sedang Dikerjakan',
    style: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  selesai: {
    label: 'Selesai',
    style: 'bg-slate-50 text-slate-600 border-slate-200',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    style: 'bg-red-50 text-red-600 border-red-200',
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
  items: [] as any[],
};

export default function AdminTransaksiPage() {
  const router = useRouter();

  const [akunSiap, setAkunSiap] = useState(false);
  const [kata, setKata] = useState('');
  const [kataAktif, setKataAktif] = useState('');
  const [status, setStatus] = useState('semua');
  const [halaman, setHalaman] = useState(1);
  const [data, setData] = useState<any>(DATA_KOSONG);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');
  const [sedangKonfirmasi, setSedangKonfirmasi] = useState('');

  const [bayar, setBayar] = useState<any>(null);
  const [errorBayar, setErrorBayar] = useState('');
  const [sedangBayar, setSedangBayar] = useState(false);

  const [dari, setDari] = useState(awalBulanWIB());
  const [sampai, setSampai] = useState(hariIniWIB());
  const [rekap, setRekap] = useState<any>(null);
  const [errorRekap, setErrorRekap] = useState('');
  const [sedangRekap, setSedangRekap] = useState(false);

  // Periksa sesi dan hak akses admin.
  useEffect(() => {
    let aktif = true;

    penggunaSaatIni()
      .then((u) => {
        if (!aktif) return;

        if (!u) {
          router.replace('/login');
        } else if (u.jenis_akun !== 'admin') {
          router.replace('/');
        } else {
          setAkunSiap(true);
        }
      })
      .catch(() => {
        if (aktif) router.replace('/login');
      });

    return () => {
      aktif = false;
    };
  }, [router]);

  // Debounce pencarian.
  useEffect(() => {
    const t = setTimeout(() => {
      setKataAktif(kata.trim());
      setHalaman(1);
    }, 350);

    return () => clearTimeout(t);
  }, [kata]);

  // Memuat daftar reservasi.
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

  // Konfirmasi reservasi.
  const handleKonfirmasi = async (id: string) => {
    setSedangKonfirmasi(id);
    setError('');
    setPesan('');

    try {
      const hasil = await konfirmasiReservasi(id);

      if (!hasil.ok) {
        setError(hasil.error || 'Reservasi gagal dikonfirmasi.');
        return;
      }

      setPesan('Reservasi dikonfirmasi.');
      await muat();
    } catch (err) {
      console.error('Gagal konfirmasi:', err);
      setError('Terjadi kesalahan saat mengonfirmasi reservasi.');
    } finally {
      setSedangKonfirmasi('');
    }
  };

  // Membuka modal pencatatan pembayaran.
  const bukaModalBayar = (item: any) => {
    setErrorBayar('');

    setBayar({
      item,
      metode: item.metode === 'transfer' ? 'transfer' : 'tunai',
      jumlah: String(
        Math.max(item.total_biaya - item.terbayar, 0)
      ),
    });
  };

  // Menyimpan pembayaran.
  const handleBayar = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setErrorBayar('');
    setSedangBayar(true);

    try {
      const hasil = await catatPembayaran({
        reservasi_id: bayar.item.id,
        jumlah: Number(bayar.jumlah),
        metode: bayar.metode,
      });

      if (!hasil.ok) {
        setErrorBayar(hasil.error || 'Pembayaran gagal dicatat.');
        return;
      }

      setBayar(null);
      setPesan('Pembayaran tercatat.');

      await muat();

      if (rekap) {
        await handleMuatRekap();
      }
    } catch (err) {
      console.error('Gagal mencatat pembayaran:', err);
      setErrorBayar('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setSedangBayar(false);
    }
  };

  // Memuat total pendapatan beserta daftar transaksi.
  const handleMuatRekap = async () => {
    setErrorRekap('');
    setSedangRekap(true);

    try {
      const hasil = await rekapTransaksi({ dari, sampai });

      if (!hasil.ok) {
        setErrorRekap(hasil.error || 'Rekap gagal dihitung.');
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

  const handleRekap = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    await handleMuatRekap();
  };

  if (!akunSiap) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Navbar />
        <p className="mt-16 text-center text-sm text-gray-500">
          Memeriksa akun...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <Navbar />

      <div className="mx-auto mt-8 max-w-6xl px-4">
        {/* Judul halaman */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Dashboard Admin: Kelola Transaksi
            </h1>
            <p className="text-xs text-gray-500">
              Konfirmasi reservasi, catat pembayaran, dan lihat rekap
              pendapatan
            </p>
          </div>

          <button
            type="button"
            onClick={muat}
            disabled={loading}
            title="Muat ulang"
            className="self-start rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
          </button>
        </div>

        {/* Rekap pendapatan berdasarkan rentang tanggal */}
        <form
          onSubmit={handleRekap}
          className="mb-3 flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row md:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">
              Dari tanggal
            </label>
            <input
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              required
              className="rounded-xl border border-gray-200 p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">
              Sampai tanggal
            </label>
            <input
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
              required
              className="rounded-xl border border-gray-200 p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <button
            type="submit"
            disabled={sedangRekap}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-pink-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-pink-600 disabled:opacity-60"
          >
            <DollarSign className="h-4 w-4" />
            {sedangRekap ? 'Menghitung...' : 'Hitung Rekap'}
          </button>

          {rekap && (
            <div className="text-sm text-gray-600 md:ml-auto">
              <span className="block">
                Total pendapatan:{' '}
                <strong className="text-pink-600">
                  {formatRupiah(rekap.total_pendapatan)}
                </strong>
              </span>
              <span className="block text-xs text-gray-500">
                {rekap.jumlah_transaksi} transaksi lunas
              </span>
            </div>
          )}
        </form>

        {errorRekap && (
          <p role="alert" className="mb-4 text-xs text-red-600">
            {errorRekap}
          </p>
        )}

        {/* Rincian transaksi berdasarkan periode rekap */}
        {rekap && (
          <section className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex flex-col gap-2 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Rincian Transaksi
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Periode {dari} sampai {sampai}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 px-4 py-3">
                <p className="text-xs text-emerald-700">
                  Total pendapatan
                </p>
                <p className="text-lg font-bold text-emerald-700">
                  {formatRupiah(rekap.total_pendapatan)}
                </p>
                <p className="text-xs text-emerald-600">
                  {rekap.jumlah_transaksi} transaksi lunas
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="border-b border-gray-100 bg-gray-50 text-xs font-bold text-gray-500">
                  <tr>
                    <th className="p-4">Tanggal &amp; Waktu</th>
                    <th className="p-4">Pelanggan</th>
                    <th className="p-4">Layanan</th>
                    <th className="p-4">Stylist</th>
                    <th className="p-4">Metode</th>
                    <th className="p-4 text-right">Nominal Dibayar</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {!rekap.items || rekap.items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-gray-400"
                      >
                        Tidak ada transaksi lunas pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    rekap.items.map((item: any) => (
                      <tr
                        key={item.id}
                        className="transition hover:bg-gray-50"
                      >
                        <td className="whitespace-nowrap p-4">
                          <span className="block font-medium text-gray-700">
                            {item.tanggal
                              ? new Date(item.tanggal).toLocaleDateString(
                                  'id-ID',
                                  {
                                    timeZone: 'Asia/Jakarta',
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  }
                                )
                              : '-'}
                          </span>

                          <span className="text-xs text-gray-400">
                            {item.tanggal
                              ? `${new Date(
                                  item.tanggal
                                ).toLocaleTimeString('id-ID', {
                                  timeZone: 'Asia/Jakarta',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })} WIB`
                              : '-'}
                          </span>
                        </td>

                        <td className="p-4 font-medium text-gray-800">
                          {item.pelanggan}
                        </td>

                        <td className="p-4">{item.layanan}</td>

                        <td className="p-4">{item.staf}</td>

                        <td className="p-4">
                          <span className="inline-flex rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs capitalize text-gray-600">
                            {item.metode}
                          </span>
                        </td>

                        <td className="whitespace-nowrap p-4 text-right font-bold text-emerald-700">
                          {formatRupiah(item.jumlah)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

                {rekap.items?.length > 0 && (
                  <tfoot className="border-t-2 border-gray-100 bg-gray-50">
                    <tr>
                      <td
                        colSpan={5}
                        className="p-4 text-right font-bold text-gray-700"
                      >
                        Total dari rincian transaksi
                      </td>

                      <td className="whitespace-nowrap p-4 text-right font-bold text-emerald-700">
                        {formatRupiah(
                          rekap.items.reduce(
                            (total: number, item: any) =>
                              total + Number(item.jumlah || 0),
                            0
                          )
                        )}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>
        )}

        {/* Filter dan pencarian reservasi */}
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />

            <input
              type="text"
              placeholder="Cari nama pelanggan, layanan, atau staf..."
              value={kata}
              onChange={(e) => setKata(e.target.value)}
              className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-4 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setHalaman(1);
              }}
              className="rounded-xl border border-gray-200 bg-white p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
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

        {/* Tabel reservasi */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs font-bold text-gray-500">
                <tr>
                  <th className="p-4">Pelanggan</th>
                  <th className="p-4">Layanan &amp; Stylist</th>
                  <th className="p-4">Jadwal</th>
                  <th className="p-4">Total &amp; Pembayaran</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading && data.items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-8 text-center text-gray-400"
                    >
                      Memuat data...
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-8 text-center text-gray-400"
                    >
                      Tidak ada reservasi yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  data.items.map((item: any) => {
                    const st = STATUS_LABEL[item.status] || {
                      label: item.status,
                      style: 'bg-gray-50 text-gray-600 border-gray-200',
                    };

                    return (
                      <tr
                        key={item.id}
                        className="transition hover:bg-gray-50/50"
                      >
                        <td className="p-4">
                          <span className="block font-bold text-gray-800">
                            {item.pelanggan}
                          </span>
                          <span className="text-xs text-gray-400">
                            #{item.id.slice(0, 8)}
                          </span>
                        </td>

                        <td className="p-4">
                          <span className="block font-semibold text-gray-700">
                            {item.layanan}
                          </span>
                          <span className="text-xs text-pink-600">
                            Stylist: {item.staf}
                          </span>
                        </td>

                        <td className="p-4">
                          <span className="block text-gray-700">
                            {item.tanggal}
                          </span>
                          <span className="text-xs text-gray-400">
                            {item.jam_mulai}–{item.jam_selesai} WIB
                          </span>
                        </td>

                        <td className="p-4">
                          <span className="block font-bold text-gray-800">
                            {formatRupiah(item.total_biaya)}
                          </span>

                          <span
                            className={`text-xs ${
                              item.lunas
                                ? 'text-emerald-600'
                                : 'text-amber-600'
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

                        <td className="p-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${st.style}`}
                          >
                            {st.label}
                          </span>
                        </td>

                        <td className="p-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {item.status === 'menunggu' && (
                              <button
                                type="button"
                                onClick={() => handleKonfirmasi(item.id)}
                                disabled={sedangKonfirmasi === item.id}
                                className="flex items-center gap-1 rounded-lg bg-emerald-100 p-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-50"
                              >
                                <CheckCircle className="h-4 w-4" />
                                {sedangKonfirmasi === item.id
                                  ? 'Memproses...'
                                  : 'Konfirmasi'}
                              </button>
                            )}

                            {item.status !== 'dibatalkan' &&
                              !item.lunas && (
                                <button
                                  type="button"
                                  onClick={() => bukaModalBayar(item)}
                                  className="flex items-center gap-1 rounded-lg bg-pink-50 p-1.5 text-xs font-medium text-pink-600 transition hover:bg-pink-100"
                                >
                                  <Wallet className="h-4 w-4" />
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

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-gray-100 p-4 text-xs text-gray-500">
            <span>{data.total} reservasi</span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setHalaman((h) => Math.max(1, h - 1))
                }
                disabled={halaman <= 1 || loading}
                className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                Sebelumnya
              </button>

              <span>
                Halaman {data.halaman} dari {data.total_halaman}
              </span>

              <button
                type="button"
                onClick={() =>
                  setHalaman((h) =>
                    Math.min(data.total_halaman, h + 1)
                  )
                }
                disabled={halaman >= data.total_halaman || loading}
                className="rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal catat pembayaran */}
      {bayar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleBayar}
            className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
          >
            <button
              type="button"
              onClick={() => setBayar(null)}
              aria-label="Tutup"
              className="absolute right-4 top-4 text-gray-400 transition hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="mb-1 text-lg font-bold text-gray-800">
              Catat Pembayaran
            </h3>

            <p className="mb-4 text-xs text-gray-500">
              {bayar.item.pelanggan} • {bayar.item.layanan} • total{' '}
              {formatRupiah(bayar.item.total_biaya)}
            </p>

            <label className="mb-1 block text-xs font-semibold text-gray-600">
              Metode
            </label>

            <select
              value={bayar.metode}
              onChange={(e) =>
                setBayar({ ...bayar, metode: e.target.value })
              }
              className="mb-4 w-full rounded-xl border border-gray-200 bg-white p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            >
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
            </select>

            <label className="mb-1 block text-xs font-semibold text-gray-600">
              Jumlah (Rp)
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
              className="mb-4 w-full rounded-xl border border-gray-200 p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />

            {errorBayar && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {errorBayar}
              </div>
            )}

            <button
              type="submit"
              disabled={sedangBayar}
              className="w-full rounded-xl bg-pink-500 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-600 disabled:opacity-60"
            >
              {sedangBayar ? 'Menyimpan...' : 'Simpan Pembayaran'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
