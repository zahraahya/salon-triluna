
'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

const BookingSelectionContext = createContext(null);

export function BookingSelectionProvider({ children }) {
  const [selectedLayanan, setSelectedLayanan] = useState([]);
  const [selectedStaf, setSelectedStaf] = useState(null);
  const [siap, setSiap] = useState(false);

  // Ambil pilihan yang tersimpan
  useEffect(() => {
    try {
      const layananTersimpan = localStorage.getItem('triluna_layanan');
      const stafTersimpan = localStorage.getItem('triluna_staf');

      if (layananTersimpan) {
        const parsed = JSON.parse(layananTersimpan);
        if (Array.isArray(parsed)) setSelectedLayanan(parsed);
      }

      if (stafTersimpan) {
        setSelectedStaf(JSON.parse(stafTersimpan));
      }
    } catch (error) {
      console.error('Gagal membaca pilihan reservasi:', error);
    } finally {
      setSiap(true);
    }
  }, []);

  // Simpan pilihan setiap kali berubah
  useEffect(() => {
    if (!siap) return;

    localStorage.setItem(
      'triluna_layanan',
      JSON.stringify(selectedLayanan)
    );

    if (selectedStaf) {
      localStorage.setItem(
        'triluna_staf',
        JSON.stringify(selectedStaf)
      );
    } else {
      localStorage.removeItem('triluna_staf');
    }
  }, [selectedLayanan, selectedStaf, siap]);

  function pilihLayanan(item) {
    if (!item?.id) return;

    setSelectedLayanan((sebelumnya) => {
      const sudahDipilih = sebelumnya.some(
        (pilihan) => pilihan.id === item.id
      );

      if (sudahDipilih) {
        return sebelumnya.filter(
          (pilihan) => pilihan.id !== item.id
        );
      }

      return [...sebelumnya, item];
    });

    setSelectedStaf(null);
  }

  function hapusSemuaPilihan() {
    setSelectedLayanan([]);
    setSelectedStaf(null);
  }

  const value = {
    selectedLayanan,
    setSelectedLayanan,
    selectedStaf,
    setSelectedStaf,
    pilihLayanan,
    hapusSemuaPilihan,
    siap,
  };

  return (
    <BookingSelectionContext.Provider value={value}>
      {children}
    </BookingSelectionContext.Provider>
  );
}

export function useBookingSelection() {
  const context = useContext(BookingSelectionContext);

  if (!context) {
    throw new Error(
      'useBookingSelection harus digunakan di dalam BookingSelectionProvider'
    );
  }

  return context;
}
