import crypto from 'node:crypto';
import sharp from 'sharp';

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

export interface OptimizeEditorialInput {
  readonly productId: 'hub' | 'tic' | 'festi' | 'linka';
  readonly slug: string;
  readonly sourceBuffer: Buffer;
  readonly altText: string;
  readonly rightsNote: string;
}

export interface OptimizedMediaArtifact {
  readonly productId: 'hub' | 'tic' | 'festi' | 'linka';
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

/**
 * Converts a source image (SVG, PNG, JPEG, WebP) into immutable, compressed AVIF and WebP variants
 * for Cloudflare R2 storage (1600x900 editorial cover and 800x450 card).
 */
export async function optimizeEditorialImage(
  input: OptimizeEditorialInput,
): Promise<readonly OptimizedMediaArtifact[]> {
  const artifacts: OptimizedMediaArtifact[] = [];

  for (const spec of EDITORIAL_VARIANTS) {
    const basePipeline = () =>
      sharp(input.sourceBuffer, { density: 144 }).resize(spec.width, spec.height, {
        fit: 'cover',
        position: 'center',
      });

    const avifBuffer = await basePipeline().avif({ quality: 52, effort: 4 }).toBuffer();
    const avifHash = sha256Hex(avifBuffer);
    artifacts.push({
      productId: input.productId,
      slug: input.slug,
      variant: spec.variant,
      format: 'avif',
      mimeType: 'image/avif',
      width: spec.width,
      height: spec.height,
      bytes: avifBuffer.byteLength,
      sha256: avifHash,
      r2Key: `${input.productId}/${input.slug}/${spec.variant}-${avifHash.slice(0, 12)}.avif`,
      altText: input.altText,
      rightsNote: input.rightsNote,
      buffer: avifBuffer,
    });

    const webpBuffer = await basePipeline().webp({ quality: 80, effort: 4 }).toBuffer();
    const webpHash = sha256Hex(webpBuffer);
    artifacts.push({
      productId: input.productId,
      slug: input.slug,
      variant: spec.variant,
      format: 'webp',
      mimeType: 'image/webp',
      width: spec.width,
      height: spec.height,
      bytes: webpBuffer.byteLength,
      sha256: webpHash,
      r2Key: `${input.productId}/${input.slug}/${spec.variant}-${webpHash.slice(0, 12)}.webp`,
      altText: input.altText,
      rightsNote: input.rightsNote,
      buffer: webpBuffer,
    });
  }

  return artifacts;
}
