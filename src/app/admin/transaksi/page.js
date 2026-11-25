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

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka || 0));

const STATUS_LABEL = {
  menunggu: { label: 'Menunggu', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  dikonfirmasi: { label: 'Dikonfirmasi', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  sedang_dikerjakan: { label: 'Sedang Dikerjakan', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  selesai: { label: 'Selesai', style: 'bg-slate-50 text-slate-600 border-slate-200' },
  dibatalkan: { label: 'Dibatalkan', style: 'bg-red-50 text-red-600 border-red-200' },
};

const hariIniWIB = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

const awalBulanWIB = () => `${hariIniWIB().slice(0, 7)}-01`;

const DATA_KOSONG = { total: 0, halaman: 1, total_halaman: 1, items: [] };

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

  // Modal catat pembayaran
  const [bayar, setBayar] = useState(null); // { item, metode, jumlah }
  const [errorBayar, setErrorBayar] = useState('');
  const [sedangBayar, setSedangBayar] = useState(false);

  // Rekap
  const [dari, setDari] = useState(awalBulanWIB());
  const [sampai, setSampai] = useState(hariIniWIB());
  const [rekap, setRekap] = useState(null);
  const [errorRekap, setErrorRekap] = useState('');
  const [sedangRekap, setSedangRekap] = useState(false);

  // Halaman ini hanya untuk admin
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

  // Pencarian ditunda sebentar supaya tidak memanggil server di tiap ketukan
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

      setPesan('Reservasi dikonfirmasi.');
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
      metode: item.metode === 'transfer' ? 'transfer' : 'tunai',
      jumlah: String(Math.max(item.total_biaya - item.terbayar, 0)),
    });
  };

  const handleBayar = async (e) => {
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

  if (!akunSiap) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Navbar />
        <p className="mt-16 text-center text-sm text-gray-500">Memeriksa akun...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 mt-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dashboard Admin: Kelola Transaksi</h1>
            <p className="text-xs text-gray-500">
              Konfirmasi reservasi, catat pembayaran, dan lihat rekap pendapatan
            </p>
          </div>

          <button
            type="button"
            onClick={muat}
            disabled={loading}
            title="Muat ulang"
            className="self-start rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Rekap pendapatan */}
        <form
          onSubmit={handleRekap}
          className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-6 flex flex-col md:flex-row md:items-end gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Dari tanggal</label>
            <input
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              required
              className="p-2 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Sampai tanggal</label>
            <input
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
              required
              className="p-2 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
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
            <div className="md:ml-auto text-sm text-gray-600">
              <span className="block">
                Total pendapatan:{' '}
                <strong className="text-pink-600">{formatRupiah(rekap.total_pendapatan)}</strong>
              </span>
              <span className="block text-xs text-gray-500">
                {rekap.jumlah_transaksi} transaksi lunas
              </span>
            </div>
          )}

          {errorRekap && <p className="text-xs text-red-600">{errorRekap}</p>}
        </form>

        {/* Filter & pencarian */}
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-6 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Cari nama pelanggan, layanan, atau staf..."
              value={kata}
              onChange={(e) => setKata(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setHalaman(1);
              }}
              className="p-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pink-300 text-gray-700"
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
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {pesan && (
          <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {pesan}
          </div>
        )}

        {/* Tabel */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50 text-xs font-bold text-gray-500 border-b border-gray-100">
                <tr>
                  <th className="p-4">Pelanggan</th>
                  <th className="p-4">Layanan & Stylist</th>
                  <th className="p-4">Jadwal</th>
                  <th className="p-4">Total & Pembayaran</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && data.items.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center p-8 text-gray-400">
                      Memuat data...
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center p-8 text-gray-400">
                      Tidak ada reservasi yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  data.items.map((item) => {
                    const st = STATUS_LABEL[item.status] || {
                      label: item.status,
                      style: 'bg-gray-50 text-gray-600 border-gray-200',
                    };

                    return (
                      <tr key={item.id} className="hover:bg-gray-50/50 transition">
                        <td className="p-4">
                          <span className="font-bold text-gray-800 block">{item.pelanggan}</span>
                          <span className="text-xs text-gray-400">#{item.id.slice(0, 8)}</span>
                        </td>

                        <td className="p-4">
                          <span className="font-semibold text-gray-700 block">{item.layanan}</span>
                          <span className="text-xs text-pink-600">Stylist: {item.staf}</span>
                        </td>

                        <td className="p-4">
                          <span className="block text-gray-700">{item.tanggal}</span>
                          <span className="text-xs text-gray-400">
                            {item.jam_mulai}–{item.jam_selesai} WIB
                          </span>
                        </td>

                        <td className="p-4">
                          <span className="font-bold text-gray-800 block">
                            {formatRupiah(item.total_biaya)}
                          </span>
                          <span
                            className={`text-xs ${item.lunas ? 'text-emerald-600' : 'text-amber-600'}`}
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
                                className="p-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg text-xs font-medium transition flex items-center gap-1 disabled:opacity-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                                {sedangKonfirmasi === item.id ? 'Memproses...' : 'Konfirmasi'}
                              </button>
                            )}

                            {item.status !== 'dibatalkan' && !item.lunas && (
                              <button
                                type="button"
                                onClick={() => bukaModalBayar(item)}
                                className="p-1.5 bg-pink-50 text-pink-600 hover:bg-pink-100 rounded-lg text-xs font-medium transition flex items-center gap-1"
                              >
                                <Wallet className="w-4 h-4" /> Catat Bayar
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

          {/* Halaman */}
          <div className="flex items-center justify-between border-t border-gray-100 p-4 text-xs text-gray-500">
            <span>{data.total} reservasi</span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHalaman((h) => Math.max(1, h - 1))}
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
                onClick={() => setHalaman((h) => Math.min(data.total_halaman, h + 1))}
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

            <h3 className="mb-1 text-lg font-bold text-gray-800">Catat Pembayaran</h3>
            <p className="mb-4 text-xs text-gray-500">
              {bayar.item.pelanggan} • {bayar.item.layanan} • total{' '}
              {formatRupiah(bayar.item.total_biaya)}
            </p>

            <label className="mb-1 block text-xs font-semibold text-gray-600">Metode</label>
            <select
              value={bayar.metode}
              onChange={(e) => setBayar({ ...bayar, metode: e.target.value })}
              className="mb-4 w-full rounded-xl border border-gray-200 bg-white p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            >
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
            </select>

            <label className="mb-1 block text-xs font-semibold text-gray-600">Jumlah (Rp)</label>
            <input
              type="number"
              min="1"
              step="1"
              value={bayar.jumlah}
              onChange={(e) => setBayar({ ...bayar, jumlah: e.target.value })}
              required
              className="mb-4 w-full rounded-xl border border-gray-200 p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-300"
            />

            {errorBayar && (
              <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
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