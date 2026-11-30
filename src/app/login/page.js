
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Scissors, Mail, Lock, ArrowRight } from 'lucide-react';
import { login } from '@/app/actions/auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const hasil = await login({ email, password });

      if (!hasil.ok) {
        setError(hasil.error);
        return;
      }

      router.push(
        hasil.data.jenisAkun === 'admin'
          ? '/admin/transaksi'
          : '/'
      );

      router.refresh();
    } catch (err) {
      console.error('Login gagal:', err);
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);

    try {
      await signIn('google', {
        callbackUrl: '/',
        redirect: true,
        prompt: 'consent select_account',
      });
    } catch (err) {
      console.error('Login Google gagal:', err);
      setError('Login Google gagal dimulai. Silakan coba lagi.');
      setGoogleLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-5 py-16 text-[#382521]">
      <div className="w-full max-w-md">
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
              Welcome Back
            </p>

            <h1 className="mt-3 font-serif text-3xl text-[#542e32]">
              Selamat Datang
            </h1>

            <p className="mt-3 text-sm leading-6 text-[#88766d]">
              Masuk ke akunmu dan lanjutkan pengalaman perawatan bersama
              Salon Triluna.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-[#e7c9c5] bg-[#fbefed] p-3 text-xs leading-5 text-[#984e4b]"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || loading}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#dfd1c6] bg-white py-3 text-sm font-medium text-[#59443d] transition hover:bg-[#faf7f2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {googleLoading ? (
              'Menghubungkan ke Google...'
            ) : (
              <>
                <svg
                  viewBox="0 0 48 48"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                    transform="translate(0 4)"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.93c4.47-4.13 7.13-10.2 7.13-17.58Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.9-5.87l-7.65-5.93c-2.12 1.42-4.84 2.26-8.25 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                  />
                </svg>
                Lanjutkan dengan Google
              </>
            )}
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#e9ded4]" />
            <span className="text-[10px] uppercase tracking-[0.15em] text-[#a18b7e]">
              atau dengan email
            </span>
            <div className="h-px flex-1 bg-[#e9ded4]" />
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-semibold text-[#59443d]"
              >
                Email
              </label>

              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#dfd1c6] bg-white py-3 pl-10 pr-4 text-sm text-[#49332e] outline-none transition placeholder:text-[#b5a69b] focus:border-[#8b4b50] focus:ring-2 focus:ring-[#8b4b50]/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-xs font-semibold text-[#59443d]"
              >
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a18b7e]" />

                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-[#dfd1c6] bg-white py-3 pl-10 pr-4 text-sm text-[#49332e] outline-none transition placeholder:text-[#b5a69b] focus:border-[#8b4b50] focus:ring-2 focus:ring-[#8b4b50]/10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#542e32] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#704247] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Memproses...
                </>
              ) : (
                <>
                  Masuk ke Akun
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-[#e9ded4] pt-6 text-center">
            <p className="text-xs text-[#88766d]">
              Belum memiliki akun?{' '}
              <Link
                href="/register"
                className="font-semibold text-[#8b4b50] underline-offset-4 hover:underline"
              >
                Daftar sekarang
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
