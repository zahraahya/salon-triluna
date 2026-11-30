
import type { ZodError } from "zod";
import { getSession } from "./session";

export async function butuhRole(...roles: string[]) {
  const session = await getSession();

  if (!session) {
    return {
      ok: false as const,
      error: "Silakan login terlebih dahulu.",
    };
  }

  if (!roles.includes(session.jenisAkun)) {
    return {
      ok: false as const,
      error: "Anda tidak memiliki akses.",
    };
  }

  return {
    ok: true as const,
    session,
  };
}

export function dataTidakValid(e: ZodError) {
  return {
    ok: false as const,
    error: "Data tidak valid.",
    fieldErrors: e.flatten().fieldErrors,
  };
}
