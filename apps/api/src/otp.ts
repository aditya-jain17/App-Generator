type OtpEntry = {
  code: string;
  expiresAt: number;
};

const OTP_TTL_MS = 5 * 60 * 1000;
const store = new Map<string, OtpEntry>();

function cleanupExpired() {
  const now = Date.now();
  for (const [email, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(email);
    }
  }
}

export function requestOtp(email: string): { code: string; expiresInSeconds: number } {
  cleanupExpired();
  const normalized = email.trim().toLowerCase();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  store.set(normalized, { code, expiresAt });
  return { code, expiresInSeconds: Math.floor(OTP_TTL_MS / 1000) };
}

export function verifyOtp(email: string, code: string): boolean {
  cleanupExpired();
  const normalized = email.trim().toLowerCase();
  const entry = store.get(normalized);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    store.delete(normalized);
    return false;
  }
  const ok = entry.code === code.trim();
  if (ok) {
    store.delete(normalized);
  }
  return ok;
}
