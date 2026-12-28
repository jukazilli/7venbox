import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDirectClient, loadRootEnv, parseEnvFlag, resolveDatabaseConfig } from '@7venbox/db';
import {
  normalizeMediaSlug,
  optimizeEditorialImage,
  type MediaProductId,
  type OptimizedMediaArtifact,
} from './optimizer.ts';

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

const VALID_PRODUCTS = new Set<MediaProductId>([
  'hub',
  'tic',
  'myfitpenpal',
  'festi',
  'linka', // LEGACY ONLY — superseded by 'likify'
  'likify',
  'recipme',
  'comchef',
  'rekfy',
]);

const SUPPORTED_EXTS = new Set(['.svg', '.png', '.jpg', '.jpeg', '.webp']);

function getRepoRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
}

function getArgValue(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) {
    return String(process.argv[idx + 1]).trim();
  }
  return null;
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

function runWranglerDelete(repoRoot: string, bucket: string, r2Key: string): void {
  const wranglerBin = path.join(repoRoot, 'node_modules/wrangler/bin/wrangler.js');
  execFileSync(
    process.execPath,
    [wranglerBin, 'r2', 'object', 'delete', `${bucket}/${r2Key}`, '--remote'],
    {
      cwd: repoRoot,
      stdio: 'inherit',
    },
  );
}

function resolveEnvArg(argv: readonly string[]): 'staging' | 'test' | 'production' {
  const spaceVal = getArgValue('--env');
  const normalizedArgs = spaceVal ? [...argv, `--env=${spaceVal}`] : [...argv];
  return parseEnvFlag(normalizedArgs);
}

async function main(): Promise<void> {
  const upload = process.argv.includes('--upload');
  const envName = resolveEnvArg(process.argv.slice(2));
  const rawProduct = (getArgValue('--product') ?? 'tic').toLowerCase() as MediaProductId;
  if (!VALID_PRODUCTS.has(rawProduct)) {
    throw new Error(`Produto inválido: "${rawProduct}".`);
  }

  const bucket =
    getArgValue('--bucket') ??
    (envName === 'production' ? 'satortenet-media-prod' : 'satortenet-media-test');

  const repoRoot = getRepoRoot();
  const dirFlag = getArgValue('--dir');
  const imagesDir = dirFlag
    ? path.resolve(dirFlag)
    : path.join(
        repoRoot,
        rawProduct === 'tic' ? 'apps/tic/public/images' : `apps/${rawProduct}/public/images`,
      );

  const manifestFlag = getArgValue('--manifest');
  const manifestPath = manifestFlag
    ? path.resolve(manifestFlag)
    : rawProduct === 'tic'
      ? path.join(repoRoot, 'apps/tic/src/content/media-manifest.json')
      : null;

  const cacheDir = path.join(repoRoot, '.cache/media-out', rawProduct);
  fs.mkdirSync(cacheDir, { recursive: true });

  const sourceFiles = fs
    .readdirSync(imagesDir)
    .filter((name) => SUPPORTED_EXTS.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b));

  if (sourceFiles.length === 0) {
    throw new Error(`Nenhuma imagem suportada (.svg/.png/.jpg/.webp) encontrada em ${imagesDir}`);
  }

  const allArtifacts: OptimizedMediaArtifact[] = [];
  const manifest: Record<string, ManifestEntry> = {};
  let sourceTotalBytes = 0;

  for (const filename of sourceFiles) {
    const ext = path.extname(filename);
    const slug = normalizeMediaSlug(path.basename(filename, ext));
    const sourcePath = path.join(imagesDir, filename);
    const sourceBuffer = fs.readFileSync(sourcePath);
    sourceTotalBytes += sourceBuffer.byteLength;

    const artifacts = await optimizeEditorialImage({
      productId: rawProduct,
      slug,
      sourceBuffer,
      altText: `Capa editorial ${slug}`,
      rightsNote: `Imagem original otimizada para ${rawProduct} (Satortenet).`,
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

  if (manifestPath) {
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  let deletedOrphans = 0;
  if (upload) {
    loadRootEnv(repoRoot, envName);
    const config = resolveDatabaseConfig();
    const client = createDirectClient(config.directUrl);
    await client.connect();
    const keysToDelete: string[] = [];
    try {
      for (const a of allArtifacts) {
        const prevRes = await client.query<{ r2_key: string }>(
          `SELECT r2_key FROM media_assets
            WHERE product_id = $1 AND slug = $2 AND variant = $3 AND format = $4
            LIMIT 1`,
          [a.productId, a.slug, a.variant, a.format],
        );
        const previousKey = prevRes.rows[0]?.r2_key ?? null;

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

        if (previousKey && previousKey !== a.r2Key) {
          keysToDelete.push(previousKey);
        }
      }
    } finally {
      await client.end();
    }

    for (const staleKey of keysToDelete) {
      try {
        runWranglerDelete(repoRoot, bucket, staleKey);
        deletedOrphans += 1;
      } catch (err) {
        console.warn(
          `aviso: falha ao remover órfão ${staleKey}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  const totalAvif = allArtifacts
    .filter((a) => a.format === 'avif')
    .reduce((sum, a) => sum + a.bytes, 0);
  const totalWebp = allArtifacts
    .filter((a) => a.format === 'webp')
    .reduce((sum, a) => sum + a.bytes, 0);

  console.log(`produto: ${rawProduct} | bucket: ${bucket}`);
  console.log(`imagens processadas: ${sourceFiles.length} (${allArtifacts.length} variantes)`);
  console.log(`fontes total: ${(sourceTotalBytes / 1024).toFixed(1)} KB`);
  console.log(`AVIF total (1600+800): ${(totalAvif / 1024).toFixed(1)} KB`);
  console.log(`WebP total (1600+800): ${(totalWebp / 1024).toFixed(1)} KB`);
  if (manifestPath) {
    console.log(`manifesto atualizado: ${path.relative(repoRoot, manifestPath)}`);
  }
  console.log(`órfãos R2 removidos: ${deletedOrphans}`);
  console.log(`upload R2/Neon: ${upload ? `concluído em ${bucket}` : 'simulação local'}`);
}

main().catch((err: unknown) => {
  console.error(`erro: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
