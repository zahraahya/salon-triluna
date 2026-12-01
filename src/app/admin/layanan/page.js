
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Pencil, Trash2, Upload, ImagePlus,
  RefreshCw, X, Save, Clock3, CheckCircle,
} from 'lucide-react';

import { penggunaSaatIni } from '@/app/actions/auth';
import {
  tambahLayanan,
  ubahLayanan,
  hapusLayanan,
} from '@/app/actions/admin';
import {
  daftarSemuaLayananAdmin,
  unggahFotoLayanan,
} from '@/app/actions/layanan-admin';

const formatRupiah = (angka) =>
  Number(angka || 0).toLocaleString('id-ID');

const inputClass =
  'w-full rounded-xl border border-[#e8ded5] bg-[#fffdfa] px-4 py-3 text-sm text-[#49332f] outline-none transition focus:border-[#783d48] focus:ring-2 focus:ring-[#783d48]/10';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#783d48] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#63313b] disabled:opacity-50';

const FORM_KOSONG = {
  nama: '',
  deskripsi: '',
  harga: '',
  durasi_menit: '',
  aktif: true,
};

export default function AdminLayananPage() {
  const router = useRouter();

  const [akunSiap, setAkunSiap] = useState(false);
  const [layanan, setLayanan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');

  const [form, setForm] = useState(FORM_KOSONG);
  const [editId, setEditId] = useState(null);
  const [sedangSimpan, setSedangSimpan] = useState(false);

  const [foto, setFoto] = useState(null);
  const [sedangUpload, setSedangUpload] = useState(false);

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

  const muatLayanan = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const hasil = await daftarSemuaLayananAdmin();

      if (!hasil.ok) {
        setError(hasil.error || 'Gagal memuat layanan.');
        return;
      }

      setLayanan(hasil.data || []);
    } catch (err) {
      console.error(err);
      setError('Terjadi kesalahan saat memuat layanan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (akunSiap) muatLayanan();
  }, [akunSiap, muatLayanan]);

  const ubahForm = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((sebelumnya) => ({
      ...sebelumnya,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const mulaiEdit = (item) => {
    setEditId(item.id);
    setForm({
      nama: item.nama || '',
      deskripsi: item.deskripsi || '',
      harga: String(item.harga ?? ''),
      durasi_menit: String(item.durasi_menit ?? ''),
      aktif: item.aktif,
    });

    setFoto(null);
    setPesan('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditId(null);
    setForm(FORM_KOSONG);
    setFoto(null);
  };

  const simpanLayanan = async (e) => {
    e.preventDefault();
    setSedangSimpan(true);
    setPesan('');

    const data = {
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim(),
      harga: Number(form.harga),
      durasi_menit: Number(form.durasi_menit),
      aktif: form.aktif,
    };

    try {
      const hasil = editId
        ? await ubahLayanan(editId, data)
        : await tambahLayanan(data);

      if (!hasil.ok) {
        setPesan(hasil.error || 'Gagal menyimpan layanan.');
        return;
      }

      setPesan('Layanan berhasil disimpan.');
      resetForm();
      await muatLayanan();
    } catch (err) {
      console.error(err);
      setPesan('Terjadi kesalahan saat menyimpan layanan.');
    } finally {
      setSedangSimpan(false);
    }
  };

  const uploadFoto = async (item) => {
    if (!foto) {
      setPesan('Pilih foto terlebih dahulu.');
      return;
    }

    setSedangUpload(true);
    setPesan('');

    try {
      const formData = new FormData();
      formData.append('foto', foto);

      const hasil = await unggahFotoLayanan(item.id, formData);

      if (!hasil.ok) {
        setPesan(hasil.error || 'Foto gagal diunggah.');
        return;
      }

      setPesan(`Foto ${item.nama} berhasil diperbarui.`);
      setFoto(null);
      await muatLayanan();
    } catch (err) {
      console.error(err);
      setPesan('Terjadi kesalahan saat mengunggah foto.');
    } finally {
      setSedangUpload(false);
    }
  };

  const hapus = async (item) => {
    const yakin = window.confirm(
      `Yakin ingin menghapus atau menonaktifkan layanan "${item.nama}"?`
    );

    if (!yakin) return;

    setPesan('');

    try {
      const hasil = await hapusLayanan(item.id);

      if (!hasil.ok) {
        setPesan(hasil.error || 'Gagal menghapus layanan.');
        return;
      }

      setPesan(
        hasil.data?.dinonaktifkan
          ? 'Layanan dinonaktifkan karena sudah memiliki reservasi.'
          : 'Layanan berhasil dihapus.'
      );

      if (editId === item.id) resetForm();

      await muatLayanan();
    } catch (err) {
      console.error(err);
      setPesan('Terjadi kesalahan saat menghapus layanan.');
    }
  };

  if (!akunSiap) {
    return (
      <main className="min-h-screen bg-[#f8f5f1] p-10 text-center text-sm text-[#817873]">
        Memeriksa akses admin...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f5f1] px-5 py-10 text-[#292725] sm:px-10">
      <div className="mx-auto max-w-7xl">

        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#946b70]">
              Administration
            </p>
            <h1 className="font-serif text-4xl text-[#794650]">
              Kelola Layanan
            </h1>
            <p className="mt-2 text-sm text-[#817873]">
              Atur informasi, harga, durasi, dan foto layanan salon.
            </p>
          </div>

          <button
            type="button"
            onClick={resetForm}
            className={buttonClass}
          >
            <Plus size={17} />
            Tambah Layanan
          </button>
        </div>

        {pesan && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#e8ded5] bg-white p-4 text-sm text-[#794650]">
            <CheckCircle size={17} />
            {pesan}
          </div>
        )}

        {/* FORM TAMBAH DAN EDIT */}
        <section className="mb-10 rounded-2xl border border-[#e9e1da] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#946b70]">
                Service Information
              </p>
              <h2 className="mt-1 font-serif text-2xl text-[#794650]">
                {editId ? 'Edit Layanan' : 'Tambah Layanan Baru'}
              </h2>
            </div>

            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-1 text-xs text-[#817873]"
              >
                <X size={16} />
                Batal
              </button>
            )}
          </div>

          <form onSubmit={simpanLayanan} className="space-y-5">
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#49332f]">
                Nama Layanan
              </label>
              <input
                name="nama"
                value={form.nama}
                onChange={ubahForm}
                className={inputClass}
                placeholder="Contoh: Creambath"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#49332f]">
                Deskripsi Layanan
              </label>
              <textarea
                name="deskripsi"
                value={form.deskripsi}
                onChange={ubahForm}
                rows={4}
                className={inputClass}
                placeholder="Jelaskan proses perawatan, cocok untuk siapa, dan manfaatnya..."
              />
              <p className="mt-2 text-[11px] text-[#9a8c84]">
                Disarankan 3–4 kalimat agar pelanggan memahami layanan.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#49332f]">
                  Harga (Rp)
                </label>
                <input
                  name="harga"
                  type="number"
                  min="0"
                  value={form.harga}
                  onChange={ubahForm}
                  className={inputClass}
                  placeholder="50000"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#49332f]">
                  Durasi (menit)
                </label>
                <input
                  name="durasi_menit"
                  type="number"
                  min="5"
                  max="600"
                  value={form.durasi_menit}
                  onChange={ubahForm}
                  className={inputClass}
                  placeholder="60"
                  required
                />
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-[#49332f]">
              <input
                type="checkbox"
                name="aktif"
                checked={form.aktif}
                onChange={ubahForm}
                className="h-4 w-4 accent-[#794650]"
              />
              Tampilkan layanan kepada pelanggan
            </label>

            <button
              type="submit"
              disabled={sedangSimpan}
              className={buttonClass}
            >
              <Save size={16} />
              {sedangSimpan ? 'Menyimpan...' : 'Simpan Layanan'}
            </button>
          </form>
        </section>

        {/* DAFTAR LAYANAN */}
        <section>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#946b70]">
                Service Management
              </p>
              <h2 className="mt-1 font-serif text-3xl text-[#794650]">
                Daftar Layanan
              </h2>
            </div>

            <button
              type="button"
              onClick={muatLayanan}
              className="flex items-center gap-2 text-xs font-semibold text-[#794650]"
            >
              <RefreshCw size={15} />
              Muat ulang
            </button>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-[#817873]">
              Memuat layanan...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-600">
              {error}
            </div>
          ) : layanan.length === 0 ? (
            <div className="rounded-xl border border-[#e9e1da] bg-white p-10 text-center text-sm text-[#817873]">
              Belum ada layanan.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {layanan.map((item) => (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-[#e9e1da] bg-white shadow-sm"
                >
                  <div className="relative h-52 bg-[#e8ddd3]">
                    {item.foto_url ? (
                      <img
                        src={item.foto_url}
                        alt={`Foto ${item.nama}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-[#b9988e]">
                        <ImagePlus size={34} />
                        <span className="mt-2 text-xs">Belum ada foto</span>
                      </div>
                    )}

                    <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] font-semibold ${
                      item.aktif
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-stone-100 text-stone-600'
                    }`}>
                      {item.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  <div className="space-y-4 p-5">
                    <div>
                      <h3 className="font-serif text-2xl text-[#794650]">
                        {item.nama}
                      </h3>

                      <p className="mt-2 line-clamp-4 text-xs leading-6 text-[#817873]">
                        {item.deskripsi || 'Belum ada deskripsi.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#e9e1da] pt-4">
                      <span className="flex items-center gap-1 text-xs text-[#817873]">
                        <Clock3 size={14} />
                        {item.durasi_menit} menit
                      </span>

                      <span className="font-serif text-lg text-[#794650]">
                        Rp {formatRupiah(item.harga)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => mulaiEdit(item)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#794650] px-4 py-3 text-xs font-semibold text-[#794650] transition hover:bg-[#794650] hover:text-white"
                    >
                      <Pencil size={15} />
                      Edit Informasi
                    </button>

                    {/* UPLOAD FOTO */}
                    <div className="rounded-xl bg-[#f8f5f1] p-4">
                      <label className="mb-2 block text-xs font-semibold text-[#49332f]">
                        {item.foto_url ? 'Ganti Foto' : 'Unggah Foto'}
                      </label>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => setFoto(e.target.files?.[0] || null)}
                        className="w-full text-xs text-[#817873] file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#794650]"
                      />

                      <p className="mt-2 text-[10px] text-[#9a8c84]">
                        JPG, PNG, WEBP. Maksimal 5 MB.
                      </p>

                      <button
                        type="button"
                        onClick={() => uploadFoto(item)}
                        disabled={!foto || sedangUpload}
                        className={`${buttonClass} mt-3 w-full`}
                      >
                        <Upload size={15} />
                        {sedangUpload ? 'Mengunggah...' : 'Upload Foto'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => hapus(item)}
                      className="flex w-full items-center justify-center gap-2 py-2 text-xs text-red-600 transition hover:text-red-800"
                    >
                      <Trash2 size={15} />
                      Hapus / Nonaktifkan
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
