"use client";

import { useState } from "react";
import { login, logout } from "@/app/actions/auth";
import { batalkanReservasi, reservasiSaya } from "@/app/actions/reservasi";
import { lihatTugasSaya, mulaiLayanan, selesaikanLayanan } from "@/app/actions/staf";
import { semuaReservasi, konfirmasiReservasi, catatPembayaran, rekapTransaksi } from "@/app/actions/admin";

export default function TesBackend() {
  const [email, setEmail] = useState("admin@example.com");
  const [pw, setPw] = useState("Password123!");
  const [rid, setRid] = useState("");
  const [out, setOut] = useState("");

  async function jalan(nama: string, f: () => Promise<unknown>) {
    const hasil = await f();
    setOut((prev) => `# ${nama}\n${JSON.stringify(hasil, null, 2)}\n\n${prev}`);
  }

  const box = { padding: 6, margin: 4 } as const;
  return (
    <main style={{ padding: 24, fontFamily: "monospace" }}>
      <div>
        <input style={box} placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input style={box} placeholder="password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button style={box} onClick={() => jalan("login", () => login({ email, password: pw }))}>Login</button>
        <button style={box} onClick={() => jalan("logout", () => logout())}>Logout</button>
      </div>
      <div>
        <input style={{ ...box, width: 340 }} placeholder="id reservasi" value={rid} onChange={(e) => setRid(e.target.value)} />
      </div>
      <div>
        <button style={box} onClick={() => jalan("reservasi saya", () => reservasiSaya())}>Reservasi saya</button>
        <button style={box} onClick={() => jalan("batalkan", () => batalkanReservasi(rid))}>Batalkan</button>
        <button style={box} onClick={() => jalan("tugas saya", () => lihatTugasSaya())}>Tugas saya (staf)</button>
        <button style={box} onClick={() => jalan("mulai", () => mulaiLayanan(rid))}>Mulai (staf)</button>
        <button style={box} onClick={() => jalan("selesai", () => selesaikanLayanan(rid))}>Selesai (staf)</button>
      </div>
      <div>
        <button style={box} onClick={() => jalan("semua reservasi", () => semuaReservasi({ halaman: 1 }))}>Semua reservasi (admin)</button>
        <button style={box} onClick={() => jalan("konfirmasi", () => konfirmasiReservasi(rid))}>Konfirmasi (admin)</button>
        <button style={box} onClick={() => jalan("bayar", () => catatPembayaran({ reservasi_id: rid, jumlah: 1000, metode: "tunai" }))}>Bayar 1000 (admin)</button>
        <button style={box} onClick={() => jalan("rekap", () => rekapTransaksi({ dari: "2026-01-01", sampai: "2026-12-31" }))}>Rekap 2026 (admin)</button>
      </div>
      <pre>{out}</pre>
    </main>
  );
}