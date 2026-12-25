import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { optimizeEditorialImage } from '../index.ts';

describe('@7venbox/media optimizer (sharp AVIF/WebP)', () => {
  it('generates deterministic 1600x900 and 800x450 AVIF and WebP variants', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#2F5BEA"/></svg>',
    );

    const artifacts = await optimizeEditorialImage({
      productId: 'tic',
      slug: 'teste-capa',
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
        /^tic\/teste-capa\/(cover-1600|card-800)-[a-f0-9]{12}\.(avif|webp)$/,
      );
      expect(artifact.bytes).toBeGreaterThan(0);
    }
  });
});
