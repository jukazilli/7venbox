import crypto from 'node:crypto';
import sharp from 'sharp';

export type MediaProductId =
  | 'hub'
  | 'tic'
  | 'myfitpenpal'
  | 'festi'
  | 'linka' // LEGACY ONLY — superseded by 'likify'
  | 'likify'
  | 'recipme'
  | 'comchef'
  | 'rekfy';

export type MediaVariantName = 'cover-1600' | 'card-800';
export type MediaFormatName = 'avif' | 'webp';

export interface MediaVariantSpec {
  readonly variant: MediaVariantName;
  readonly width: number;
  readonly height: number;
}

export const EDITORIAL_VARIANTS: readonly MediaVariantSpec[] = [
  { variant: 'cover-1600', width: 1600, height: 900 },
  { variant: 'card-800', width: 800, height: 450 },
];

export const MEDIA_BUDGET_BYTES: Readonly<
  Record<MediaVariantName, Readonly<Record<MediaFormatName, number>>>
> = {
  'cover-1600': { avif: 180_000, webp: 280_000 },
  'card-800': { avif: 70_000, webp: 110_000 },
};

const QUALITY_LADDERS: Readonly<
  Record<MediaVariantName, Readonly<Record<MediaFormatName, readonly number[]>>>
> = {
  'cover-1600': {
    avif: [48, 42, 38, 34],
    webp: [76, 70, 64, 60],
  },
  'card-800': {
    avif: [46, 40, 36, 34],
    webp: [74, 68, 62, 58],
  },
};

export interface OptimizeEditorialInput {
  readonly productId: MediaProductId;
  readonly slug: string;
  readonly sourceBuffer: Buffer;
  readonly altText: string;
  readonly rightsNote: string;
}

export interface OptimizedMediaArtifact {
  readonly productId: MediaProductId;
  readonly slug: string;
  readonly variant: MediaVariantName;
  readonly format: MediaFormatName;
  readonly mimeType: 'image/avif' | 'image/webp';
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly sha256: string;
  readonly r2Key: string;
  readonly altText: string;
  readonly rightsNote: string;
  readonly buffer: Buffer;
}

function sha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function normalizeMediaSlug(raw: string): string {
  return String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function buildNormalizedR2Key(
  productId: MediaProductId,
  slug: string,
  variant: MediaVariantName,
  hash12: string,
  format: MediaFormatName,
): string {
  const safeSlug = normalizeMediaSlug(slug);
  if (safeSlug.length < 2) {
    throw new Error(`Slug de mídia inválido: "${slug}"`);
  }
  return `${productId}/${safeSlug}/${variant}-${hash12.slice(0, 12)}.${format}`;
}

/**
 * Validates binary magic headers for AVIF (ISO BMFF `ftyp` + brand) and WebP (`RIFF....WEBP`).
 */
export function validateImageMagicBytes(bytes: Uint8Array, format: MediaFormatName): boolean {
  if (bytes.byteLength < 16) return false;
  if (format === 'webp') {
    const riff = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    const webp = bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    return riff && webp;
  }
  // AVIF uses ISO BMFF container: bytes 4..7 == 'ftyp', bytes 8..15 contain 'avif', 'avis', or 'mif1'
  const ftyp = bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  if (!ftyp) return false;
  const brandSlice = String.fromCharCode(...bytes.slice(8, 16));
  return brandSlice.includes('avif') || brandSlice.includes('avis') || brandSlice.includes('mif1');
}

async function encodeWithinBudget(
  sourceBuffer: Buffer,
  spec: MediaVariantSpec,
  format: MediaFormatName,
): Promise<Buffer> {
  const budget = MEDIA_BUDGET_BYTES[spec.variant][format];
  const ladder = QUALITY_LADDERS[spec.variant][format];
  let lastBuffer: Buffer | null = null;

  for (const quality of ladder) {
    const pipeline = sharp(sourceBuffer, { density: 144 }).resize(spec.width, spec.height, {
      fit: 'cover',
      position: 'center',
    });
    const encoded =
      format === 'avif'
        ? await pipeline.avif({ quality, effort: 5 }).toBuffer()
        : await pipeline.webp({ quality, effort: 5 }).toBuffer();
    lastBuffer = encoded;
    if (encoded.byteLength <= budget) {
      return encoded;
    }
  }

  return lastBuffer as Buffer;
}

/**
 * Converts a source image (SVG, PNG, JPEG, WebP) into immutable, budget-compressed AVIF and WebP
 * variants for Cloudflare R2 storage (`<productId>/<slug>/<variant>-<hash12>.<avif|webp>`).
 */
export async function optimizeEditorialImage(
  input: OptimizeEditorialInput,
): Promise<readonly OptimizedMediaArtifact[]> {
  const normalizedSlug = normalizeMediaSlug(input.slug);
  if (normalizedSlug.length < 2) {
    throw new Error(`Slug de mídia inválido: "${input.slug}"`);
  }

  const artifacts: OptimizedMediaArtifact[] = [];

  for (const spec of EDITORIAL_VARIANTS) {
    for (const format of ['avif', 'webp'] as const) {
      const buffer = await encodeWithinBudget(input.sourceBuffer, spec, format);
      const hash = sha256Hex(buffer);
      artifacts.push({
        productId: input.productId,
        slug: normalizedSlug,
        variant: spec.variant,
        format,
        mimeType: format === 'avif' ? 'image/avif' : 'image/webp',
        width: spec.width,
        height: spec.height,
        bytes: buffer.byteLength,
        sha256: hash,
        r2Key: buildNormalizedR2Key(input.productId, normalizedSlug, spec.variant, hash, format),
        altText: input.altText,
        rightsNote: input.rightsNote,
        buffer,
      });
    }
  }

  return artifacts;
}
