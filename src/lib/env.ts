function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export function getMongoUri(): string {
  return requireEnv("MONGODB_URI");
}

export function getAdminPassword(): string {
  return requireEnv("ADMIN_PASSWORD");
}

export function getSessionSecret(): string {
  return requireEnv("SESSION_SECRET");
}

export function getPublicBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (!raw) return "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
