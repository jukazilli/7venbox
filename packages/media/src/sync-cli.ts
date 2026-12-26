import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDirectClient, loadRootEnv, parseEnvFlag, resolveDatabaseConfig } from '@7venbox/db';
import { optimizeEditorialImage, type OptimizedMediaArtifact } from './optimizer.ts';

interface ManifestEntry {
  readonly coverAvif: string;
  readonly coverWebp: string;
  readonly cardAvif: string;
  readonly cardWebp: string;
  readonly coverBytesAvif: number;
  readonly coverBytesWebp: number;
  readonly cardBytesAvif: number;
  readonly cardBytesWebp: number;
}

function getRepoRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
}

function runWranglerPut(
  repoRoot: string,
  bucket: string,
  artifact: OptimizedMediaArtifact,
  filePath: string,
): void {
  const wranglerBin = path.join(repoRoot, 'node_modules/wrangler/bin/wrangler.js');
  execFileSync(
    process.execPath,
    [
      wranglerBin,
      'r2',
      'object',
      'put',
      `${bucket}/${artifact.r2Key}`,
      '--file',
      filePath,
      '--content-type',
      artifact.mimeType,
      '--cache-control',
      'public, max-age=31536000, immutable',
      '--remote',
    ],
    {
      cwd: repoRoot,
      stdio: 'inherit',
    },
  );
}

async function main(): Promise<void> {
  const upload = process.argv.includes('--upload');
  const bucketFlagIdx = process.argv.indexOf('--bucket');
  const bucket =
    bucketFlagIdx >= 0 && process.argv[bucketFlagIdx + 1]
      ? String(process.argv[bucketFlagIdx + 1])
      : 'satortenet-media-staging';

  const repoRoot = getRepoRoot();
  const imagesDir = path.join(repoRoot, 'apps/tic/public/images');
  const cacheDir = path.join(repoRoot, '.cache/media-out');
  const manifestPath = path.join(repoRoot, 'apps/tic/src/content/media-manifest.json');

  fs.mkdirSync(cacheDir, { recursive: true });

  const svgFiles = fs
    .readdirSync(imagesDir)
    .filter((name) => name.endsWith('.svg'))
    .sort((a, b) => a.localeCompare(b));

  if (svgFiles.length === 0) {
    throw new Error(`Nenhuma imagem SVG encontrada em ${imagesDir}`);
  }

  const allArtifacts: OptimizedMediaArtifact[] = [];
  const manifest: Record<string, ManifestEntry> = {};
  let sourceTotalBytes = 0;

  for (const filename of svgFiles) {
    const slug = filename.replace(/\.svg$/, '');
    const sourcePath = path.join(imagesDir, filename);
    const sourceBuffer = fs.readFileSync(sourcePath);
    sourceTotalBytes += sourceBuffer.byteLength;

    const artifacts = await optimizeEditorialImage({
      productId: 'tic',
      slug,
      sourceBuffer,
      altText: `Capa editorial ${slug}`,
      rightsNote: 'Ilustração original produzida para o Tic (Satortenet).',
    });

    for (const artifact of artifacts) {
      const localPath = path.join(cacheDir, artifact.r2Key.replaceAll('/', '__'));
      fs.writeFileSync(localPath, artifact.buffer);
      allArtifacts.push(artifact);
      if (upload) {
        runWranglerPut(repoRoot, bucket, artifact, localPath);
      }
    }

    const coverAvif = artifacts.find((a) => a.variant === 'cover-1600' && a.format === 'avif');
    const coverWebp = artifacts.find((a) => a.variant === 'cover-1600' && a.format === 'webp');
    const cardAvif = artifacts.find((a) => a.variant === 'card-800' && a.format === 'avif');
    const cardWebp = artifacts.find((a) => a.variant === 'card-800' && a.format === 'webp');

    if (coverAvif && coverWebp && cardAvif && cardWebp) {
      manifest[slug] = {
        coverAvif: `/media/${coverAvif.r2Key}`,
        coverWebp: `/media/${coverWebp.r2Key}`,
        cardAvif: `/media/${cardAvif.r2Key}`,
        cardWebp: `/media/${cardWebp.r2Key}`,
        coverBytesAvif: coverAvif.bytes,
        coverBytesWebp: coverWebp.bytes,
        cardBytesAvif: cardAvif.bytes,
        cardBytesWebp: cardWebp.bytes,
      };
    }
  }

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  if (upload) {
    const envName = parseEnvFlag(process.argv.slice(2));
    loadRootEnv(repoRoot, envName);
    const config = resolveDatabaseConfig();
    const client = createDirectClient(config.directUrl);
    await client.connect();
    try {
      for (const a of allArtifacts) {
        await client.query(
          `INSERT INTO media_assets (
             product_id, slug, variant, format, r2_key, mime_type, width, height, bytes, sha256, alt_text, rights_note
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (product_id, slug, variant, format) DO UPDATE SET
             r2_key = EXCLUDED.r2_key,
             mime_type = EXCLUDED.mime_type,
             width = EXCLUDED.width,
             height = EXCLUDED.height,
             bytes = EXCLUDED.bytes,
             sha256 = EXCLUDED.sha256,
             alt_text = EXCLUDED.alt_text,
             rights_note = EXCLUDED.rights_note,
             updated_at = now()`,
          [
            a.productId,
            a.slug,
            a.variant,
            a.format,
            a.r2Key,
            a.mimeType,
            a.width,
            a.height,
            a.bytes,
            a.sha256,
            a.altText,
            a.rightsNote,
          ],
        );
      }
    } finally {
      await client.end();
    }
  }

  const totalAvif = allArtifacts
    .filter((a) => a.format === 'avif')
    .reduce((sum, a) => sum + a.bytes, 0);
  const totalWebp = allArtifacts
    .filter((a) => a.format === 'webp')
    .reduce((sum, a) => sum + a.bytes, 0);

  console.log(`imagens processadas: ${svgFiles.length} (${allArtifacts.length} variantes)`);
  console.log(`fontes SVG total: ${(sourceTotalBytes / 1024).toFixed(1)} KB`);
  console.log(`AVIF total (1600+800): ${(totalAvif / 1024).toFixed(1)} KB`);
  console.log(`WebP total (1600+800): ${(totalWebp / 1024).toFixed(1)} KB`);
  console.log(`manifesto atualizado: apps/tic/src/content/media-manifest.json`);
  console.log(`upload R2/Neon: ${upload ? `concluído em ${bucket}` : 'simulação local'}`);
}

main().catch((err: unknown) => {
  console.error(`erro: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
