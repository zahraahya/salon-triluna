
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Scissors,
  User,
  Mail,
  Lock,
  Phone,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import { registrasi } from '@/app/actions/auth';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    password: '',
    no_hp: '',
    jenis_kelamin: 'perempuan',
  });

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);

    try {
      const hasil = await registrasi({
        ...formData,
        no_hp: formData.no_hp.replace(/[\s-]/g, ''),
      });

      if (!hasil.ok) {
        setError(hasil.error);
        setFieldErrors(hasil.fieldErrors || {});
        return;
      }

      router.push('/');
      router.refresh();
    } catch (err) {
      console.error('Registrasi gagal:', err);
      setError('Terjadi kesalahan, silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const pesan = (nama) =>
    fieldErrors[nama] ? (
      <p className="mt-1.5 text-xs text-[#984e4b]">
        {fieldErrors[nama][0]}
      </p>
    ) : null;

  const inputClass =
    'w-full rounded-lg border border-[#dfd1c6] bg-white py-3 pl-10 pr-4 text-sm text-[#49332e] outline-none transition placeholder:text-[#b5a69b] focus:border-[#8b4b50] focus:ring-2 focus:ring-[#8b4b50]/10';

  const labelClass =
    'mb-2 block text-xs font-semibold text-[#59443d]';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-14 text-[#382521]">
      <div className="w-full max-w-lg">
        <div className="mb-7 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[#8b6259] transition hover:text-[#542e32]"
          >
            <Scissors size={15} />
            Salon Triluna
          </Link>
        </div>

        <div className="rounded-2xl border border-[#e9ded4] bg-[#fffdf9] p-7 shadow-[0_12px_45px_rgba(76,48,39,0.06)] sm:p-9">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#f0e6df] text-[#75474a]">
              <Scissors size={23} strokeWidth={1.5} />
            </div>

            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a16b61]">
              Join Our Community
            </p>

            <h1 className="mt-3 font-serif text-3xl text-[#542e32]">
              Buat Akun Baru
            </h1>

            <p className="mt-3 text-sm leading-6 text-[#88766d]">
              Daftar untuk mulai menikmati pengalaman perawatan dan
              reservasi bersama Salon Triluna.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#e7c9c5] bg-[#fbefed] p-3 text-xs leading-5 text-[#984e4b]"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="nama" className={labelClass}>
                Nama Lengkap
              </label>

              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <input
                  id="nama"
                  type="text"
                  name="nama"
                  autoComplete="name"
                  placeholder="Masukkan nama lengkap"
                  value={formData.nama}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              {pesan('nama')}
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>

              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              {pesan('email')}
            </div>

            <div>
              <label htmlFor="no_hp" className={labelClass}>
                Nomor HP / WhatsApp
              </label>

              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <input
                  id="no_hp"
                  type="tel"
                  name="no_hp"
                  autoComplete="tel"
                  placeholder="08123456789"
                  value={formData.no_hp}
                  onChange={handleChange}
                  required
                  className={inputClass}
                />
              </div>

              {pesan('no_hp')}
            </div>

            <div>
              <label htmlFor="jenis_kelamin" className={labelClass}>
                Jenis Kelamin
              </label>

              <div className="relative">
                <UserCheck className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <select
                  id="jenis_kelamin"
                  name="jenis_kelamin"
                  value={formData.jenis_kelamin}
                  onChange={handleChange}
                  className={`${inputClass} appearance-none`}
                >
                  <option value="perempuan">Perempuan</option>
                  <option value="laki_laki">Laki-Laki</option>
                </select>
              </div>

              {pesan('jenis_kelamin')}
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <input
                  id="password"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  className={inputClass}
                />
              </div>

              <p className="mt-1.5 text-[11px] text-[#a18b7e]">
                Gunakan minimal 8 karakter untuk password akunmu.
              </p>

              {pesan('password')}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#542e32] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#704247] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Memproses...
                </>
              ) : (
                <>
                  Daftar Akun
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-[#e9ded4] pt-6 text-center">
            <p className="text-xs text-[#88766d]">
              Sudah punya akun?{' '}
              <Link
                href="/login"
                className="font-semibold text-[#8b4b50] underline-offset-4 hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] tracking-wide text-[#a18b7e]">
          YOUR BEAUTY, OUR PRIORITY.
        </p>
      </div>
    </main>
  );
}
