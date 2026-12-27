import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  MEDIA_BUDGET_BYTES,
  buildNormalizedR2Key,
  normalizeMediaSlug,
  optimizeEditorialImage,
  validateImageMagicBytes,
} from '../index.ts';

describe('@7venbox/media optimizer (sharp AVIF/WebP)', () => {
  it('normalizes slugs and builds immutable normalized R2 keys', () => {
    expect(normalizeMediaSlug('Guia de Implantação ERP — NF-e!')).toBe(
      'guia-de-implantacao-erp-nf-e',
    );
    expect(
      buildNormalizedR2Key('rekfy', 'Guia ERP', 'cover-1600', 'abcdef1234567890', 'avif'),
    ).toBe('rekfy/guia-erp/cover-1600-abcdef123456.avif');
  });

  it('generates deterministic 1600x900 and 800x450 AVIF and WebP variants for rekfy and myfitpenpal', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#D9433D"/></svg>',
    );

    for (const productId of ['tic', 'rekfy', 'myfitpenpal'] as const) {
      const artifacts = await optimizeEditorialImage({
        productId,
        slug: 'Teste Capa Ação',
        sourceBuffer: svg,
        altText: 'Capa teste',
        rightsNote: 'Teste unitário',
      });

      expect(artifacts).toHaveLength(4);
      expect(artifacts.map((a) => `${a.variant}:${a.format}`)).toEqual([
        'cover-1600:avif',
        'cover-1600:webp',
        'card-800:avif',
        'card-800:webp',
      ]);

      for (const artifact of artifacts) {
        const meta = await sharp(artifact.buffer).metadata();
        expect(meta.width).toBe(artifact.width);
        expect(meta.height).toBe(artifact.height);
        expect(artifact.r2Key).toMatch(
          new RegExp(
            `^${productId}/teste-capa-acao/(cover-1600|card-800)-[a-f0-9]{12}\\.(avif|webp)$`,
          ),
        );
        expect(artifact.bytes).toBeLessThanOrEqual(
          MEDIA_BUDGET_BYTES[artifact.variant][artifact.format],
        );
        expect(validateImageMagicBytes(artifact.buffer, artifact.format)).toBe(true);
      }
    }
  });

  it('keeps complex gradient PNG outputs within R2 size budgets', async () => {
    const pngBuffer = await sharp({
      create: {
        width: 1600,
        height: 900,
        channels: 4,
        background: { r: 15, g: 25, b: 42, alpha: 1 },
      },
    })
      .composite([
        {
          input: Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#0B1320"/>
                  <stop offset="50%" stop-color="#D9433D"/>
                  <stop offset="100%" stop-color="#087968"/>
                </linearGradient>
              </defs>
              <rect width="1600" height="900" fill="url(#g)"/>
              <circle cx="1200" cy="300" r="240" fill="#ffffff" fill-opacity="0.18"/>
              <circle cx="420" cy="680" r="180" fill="#2dd4bf" fill-opacity="0.22"/>
            </svg>`,
          ),
        },
      ])
      .png()
      .toBuffer();

    const artifacts = await optimizeEditorialImage({
      productId: 'rekfy',
      slug: 'gradiente-complexo',
      sourceBuffer: pngBuffer,
      altText: 'Gradiente editorial',
      rightsNote: 'Teste de orçamento R2',
    });

    for (const artifact of artifacts) {
      expect(artifact.bytes).toBeLessThanOrEqual(
        MEDIA_BUDGET_BYTES[artifact.variant][artifact.format],
      );
      expect(validateImageMagicBytes(artifact.buffer, artifact.format)).toBe(true);
    }
  });

  it('rejects disguised non-AVIF/WebP magic bytes', () => {
    const fakePng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const fakeText = new TextEncoder().encode('not-an-image-payload-at-all');
    expect(validateImageMagicBytes(fakePng, 'webp')).toBe(false);
    expect(validateImageMagicBytes(fakePng, 'avif')).toBe(false);
    expect(validateImageMagicBytes(fakeText, 'webp')).toBe(false);
    expect(validateImageMagicBytes(fakeText, 'avif')).toBe(false);
  });
});
