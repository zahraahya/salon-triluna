
import { Plus_Jakarta_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';

import Navbar from '@/components/Navbar';
import { BookingSelectionProvider } from '@/app/context/BookingSelectionContext';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  display: 'swap',
});

const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata = {
  title: {
    default: 'Salon Triluna | Beauty & Self Care',
    template: '%s | Salon Triluna',
  },
  description:
    'Temukan pengalaman perawatan kecantikan yang nyaman dan personal bersama Salon Triluna. Lihat layanan dan reservasi jadwal perawatanmu secara online.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${playfair.variable}`}>
      <body className="flex min-h-screen flex-col">
        <BookingSelectionProvider>
          <Navbar />
          <div className="flex-1">
            {children}
          </div>
        </BookingSelectionProvider>
      </body>
    </html>
  );
}
