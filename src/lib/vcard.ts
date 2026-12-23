export interface VCardBrandInput {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  instagramUrl?: string;
}

function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildVCard(brand: VCardBrandInput): string {
  const lines: string[] = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${escapeVCard(brand.name)}`,
    `ORG:${escapeVCard(brand.name)}`,
    `TEL;TYPE=CELL:${brand.phone}`,
  ];

  if (brand.email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(brand.email)}`);
  }

  if (brand.address) {
    lines.push(`ADR;TYPE=WORK:;;${escapeVCard(brand.address)};;;;`);
  }

  if (brand.instagramUrl) {
    lines.push(`URL:${brand.instagramUrl}`);
  }

  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
}

export function toSafeFilename(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "contact"}.vcf`;
}
