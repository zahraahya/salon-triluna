
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  X,
  CreditCard,
} from 'lucide-react';

import {
  buatPembayaranMidtrans,
  sinkronPembayaran,
} from '@/app/actions/pembayaran';

const SNAP_URL = 'https://app.sandbox.midtrans.com/snap/snap.js';
const PERSEN_DP = 30;

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

export default function PaymentModal({
  isOpen,
  onClose,
  bookingData,
  onPaymentSuccess,
}) {
  const [snapReady, setSnapReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const total = useMemo(() => {
    return Number(
      bookingData?.total_biaya ??
      bookingData?.totalBiaya ??
      bookingData?.total ??
      0
    );
  }, [bookingData]);

  const dp = Math.ceil((total * PERSEN_DP) / 100);
  const sisa = Math.max(0, total - dp);

  // Memuat Midtrans Snap SDK.
  useEffect(() => {
    if (!isOpen) return;

    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;

    if (!clientKey) {
      setError(
        'Konfigurasi Midtrans belum tersedia. Periksa NEXT_PUBLIC_MIDTRANS_CLIENT_KEY.'
      );
      return;
    }

    if (window.snap) {
      setSnapReady(true);
      return;
    }

    let script = document.querySelector(
      `script[src="${SNAP_URL}"]`
    );

    let createdHere = false;

    const handleLoad = () => {
      if (window.snap) {
        setSnapReady(true);
        setError('');
      } else {
        setError('Midtrans gagal dimuat. Muat ulang halaman.');
      }
    };

    const handleError = () => {
      setError(
        'Tidak dapat memuat Midtrans. Periksa koneksi internet.'
      );
    };

    if (!script) {
      script = document.createElement('script');
      script.src = SNAP_URL;
      script.async = true;
      script.setAttribute('data-client-key', clientKey);
      createdHere = true;
    }

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);

    if (createdHere) {
      document.body.appendChild(script);
    } else if (window.snap) {
      handleLoad();
    }

    return () => {
      script?.removeEventListener('load', handleLoad);
      script?.removeEventListener('error', handleError);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  async function bayarDP() {
    setError('');

    const reservasiId =
      bookingData?.reservasi_id ??
      bookingData?.reservasiId ??
      bookingData?.id;

    if (!reservasiId) {
      setError(
        'ID reservasi tidak ditemukan. Silakan muat ulang data reservasi.'
      );
      return;
    }

    if (!total || total <= 0) {
      setError('Total reservasi tidak valid.');
      return;
    }

    if (!snapReady || !window.snap) {
      setError(
        'Midtrans belum siap. Tunggu sebentar, lalu coba lagi.'
      );
      return;
    }

    setLoading(true);

    try {
      // Meminta server membuat transaksi DP dan Snap Token.
      const hasil = await buatPembayaranMidtrans({
        reservasi_id: reservasiId,
      });

      if (!hasil?.ok || !hasil?.data?.token) {
        throw new Error(
          hasil?.error || 'Server gagal membuat transaksi DP.'
        );
      }

      const token = hasil.data.token;
      const orderId = hasil.data.order_id;

      if (!orderId) {
        throw new Error(
          'Order ID tidak ditemukan dari server pembayaran.'
        );
      }

      // Membuka popup pembayaran Midtrans Sandbox.
      window.snap.pay(token, {
        onSuccess: async () => {
          try {
            const sinkron = await sinkronPembayaran({
              order_id: orderId,
            });

            if (!sinkron?.ok) {
              setError(
                sinkron?.error ||
                'Pembayaran berhasil dikirim, tetapi status belum tersinkron.'
              );
              return;
            }

            if (sinkron?.data?.status === 'lunas') {
              onPaymentSuccess?.(sinkron.data);
              onClose?.();
            } else {
              setError(
                'Pembayaran diterima. Status sedang diperbarui, silakan periksa reservasi.'
              );
            }
          } catch (err) {
            console.error('Sinkronisasi pembayaran gagal:', err);
            setError(
              'Pembayaran berhasil, tetapi status belum tersinkron. Periksa kembali status reservasi.'
            );
          } finally {
            setLoading(false);
          }
        },

        onPending: async () => {
          try {
            await sinkronPembayaran({
              order_id: orderId,
            });
          } catch (err) {
            console.error('Sinkronisasi pembayaran pending:', err);
          } finally {
            setLoading(false);
          }

          setError(
            'Pembayaran belum selesai. Selesaikan pembayaran sesuai instruksi Midtrans.'
          );
        },

        onError: (result) => {
          console.error('Midtrans payment error:', result);
          setError(
            'Pembayaran gagal diproses oleh Midtrans. Silakan coba lagi.'
          );
          setLoading(false);
        },

        onClose: () => {
          setLoading(false);
        },
      });
    } catch (err) {
      console.error('Gagal membuat pembayaran DP:', err);

      setError(
        err?.message ||
        'DP belum bisa diproses. Periksa konfigurasi dan respons server pembayaran.'
      );

      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose?.();
        }
      }}
    >
      <div className="relative my-auto w-full max-w-md overflow-hidden rounded-2xl bg-[#FFFDF8] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8DFD1] px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-[#493628]">
              Pembayaran Reservasi
            </h2>
            <p className="mt-1 text-sm text-[#8C7867]">
              Selesaikan pembayaran uang muka
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Tutup pembayaran"
            className="rounded-full p-2 text-[#806B59] transition hover:bg-[#F1E9DE] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Total reservasi */}
          <div className="rounded-xl bg-[#F4EDE3] p-4">
            <p className="text-sm text-[#806B59]">
              Total Reservasi
            </p>
            <p className="mt-1 text-2xl font-bold text-[#493628]">
              {formatRupiah(total)}
            </p>
          </div>

          {/* DP */}
          <div className="rounded-xl border border-[#B8A089] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#493628]">
                  DP {PERSEN_DP}% · Bayar sekarang
                </p>
                <p className="mt-1 text-sm text-[#8C7867]">
                  Dibayar secara online
                </p>
              </div>

              <p className="shrink-0 text-lg font-bold text-[#76563F]">
                {formatRupiah(dp)}
              </p>
            </div>
          </div>

          {/* Sisa pembayaran */}
          <div className="rounded-xl border border-[#E8DFD1] bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#493628]">
                  Sisa {100 - PERSEN_DP}%
                </p>
                <p className="mt-1 text-sm text-[#8C7867]">
                  Dibayar saat di salon
                </p>
              </div>

              <p className="shrink-0 font-bold text-[#493628]">
                {formatRupiah(sisa)}
              </p>
            </div>
          </div>

          {/* Informasi pembayaran tunai */}
          <div className="flex items-start gap-3 rounded-xl bg-[#F8F3EB] p-4">
            <Banknote
              size={21}
              className="mt-0.5 shrink-0 text-[#76563F]"
            />

            <div>
              <p className="font-semibold text-[#493628]">
                Pembayaran di salon
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#806B59]">
                Sisa biaya dibayarkan langsung di salon setelah
                atau sesuai layanan yang diterima.
              </p>
            </div>
          </div>

          {/* Pesan error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </div>
          )}

          {/* Tombol Midtrans */}
          <button
            type="button"
            onClick={bayarDP}
            disabled={loading || !snapReady || total <= 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#76563F] px-5 py-3.5 font-semibold text-white transition hover:bg-[#60432F] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <LoaderCircle size={19} className="animate-spin" />
                Memproses pembayaran...
              </>
            ) : !snapReady ? (
              <>
                <LoaderCircle size={19} className="animate-spin" />
                Menghubungkan ke pembayaran...
              </>
            ) : (
              <>
                <CreditCard size={19} />
                Bayar DP Sekarang
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-2 text-center text-xs text-[#8C7867]">
            <CheckCircle2 size={15} />
            <span>DP dibayar sekarang, sisanya saat di salon.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
