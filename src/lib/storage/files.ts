import { promises as fs } from "node:fs";
import path from "node:path";
import { sha256Hex } from "../privacy.ts";

/**
 * $0/month Nonprofit Evidence Storage Adapter.
 *
 * - Local / Hackathon: `LocalFileStorage` saves compressed evidences under `public/uploads/`.
 * - Production ($0/month): swap this single adapter for Cloudflare R2 (10 GB free
 *   ≈ 65,000 compressed 150 KB evidences, $0 egress bandwidth) without touching API contracts.
 */
export interface StoredEvidenceFile {
  fileUrl: string;
  fileName: string;
  sha256Hash: string;
  sizeBytes: number;
}

export interface EvidenceStorage {
  save(
    buffer: Uint8Array,
    originalName: string,
    mimeType: string,
  ): Promise<StoredEvidenceFile>;
}

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function sanitizeFilename(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
  return base.slice(-80) || "evidencia.bin";
}

class LocalFileStorage implements EvidenceStorage {
  async save(
    buffer: Uint8Array,
    originalName: string,
    _mimeType: string,
  ): Promise<StoredEvidenceFile> {
    void _mimeType;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const sha256Hash = await sha256Hex(buffer);
    const safeName = `${Date.now()}-${sanitizeFilename(originalName)}`;
    await fs.writeFile(path.join(UPLOAD_DIR, safeName), buffer);
    return {
      fileUrl: `/uploads/${safeName}`,
      fileName: safeName,
      sha256Hash,
      sizeBytes: buffer.byteLength,
    };
  }
}

export const evidenceStorage: EvidenceStorage = new LocalFileStorage();
