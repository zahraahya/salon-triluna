
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { buatSession } from "@/lib/session";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],

  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google" || !user.email) {
        return false;
      }

      try {
        const email = user.email.toLowerCase();

        // Cari akun berdasarkan email Google
        let pengguna = await prisma.pengguna.findUnique({
          where: { email },
        });

        // Jika belum punya akun, buat akun pelanggan baru
        if (!pengguna) {
          const passwordHash = await bcrypt.hash(
            randomUUID(),
            10
          );

          pengguna = await prisma.pengguna.create({
            data: {
              nama: user.name || email.split("@")[0],
              email: email,
              password_hash: passwordHash,
              jenis_kelamin: "tidak_diketahui",
              jenis_akun: "pelanggan",
            },
          });
        }

        // Buat session login untuk website
        await buatSession(
          pengguna.id,
          pengguna.jenis_akun
        );

        return true;
      } catch (error) {
        console.error("Login Google gagal:", error);
        return false;
      }
    },
  },
};

export default NextAuth;
