import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const distAssetsDir = path.resolve(import.meta.dirname, '..', 'dist', 'assets');

if (!fs.existsSync(distAssetsDir)) {
  console.error(`ERROR: Build output directory not found: ${distAssetsDir}. Run "npm run build" first.`);
  process.exit(1);
}

const files = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.js'));
const indexFile = files.find((f) => /^index-.*\.js$/.test(f));

if (!indexFile) {
  console.error('ERROR: Main entry chunk index-*.js not found in dist/assets');
  process.exit(1);
}

const MAX_INDEX_RAW_BYTES = 350 * 1024;
const MAX_INDEX_GZIP_BYTES = 110 * 1024;
const MAX_PYQ_CHUNK_GZIP_BYTES = 450 * 1024;

const indexBuf = fs.readFileSync(path.join(distAssetsDir, indexFile));
const indexGzipBytes = zlib.gzipSync(indexBuf).length;

console.log(
  `Entry chunk ${indexFile}: raw=${(indexBuf.length / 1024).toFixed(2)} kB, gzip=${(indexGzipBytes / 1024).toFixed(2)} kB`
);

let failed = false;

if (indexBuf.length > MAX_INDEX_RAW_BYTES || indexGzipBytes > MAX_INDEX_GZIP_BYTES) {
  console.error(
    `BUDGET EXCEEDED: ${indexFile} exceeded entry limit (raw <= 350 kB, gzip <= 110 kB).`
  );
  failed = true;
}

const monolithicPyq = files.filter((f) => /^class(9|10|11|12)_pyq-.*\.js$/.test(f));
if (monolithicPyq.length > 0) {
  console.error(
    `BUDGET VIOLATION: Monolithic class*_pyq chunk(s) detected: ${monolithicPyq.join(', ')}. Use subject-split pyqVaultLoader.`
  );
  failed = true;
}

const pyqChunks = files.filter((f) => /^pyq-.*\.js$/.test(f));
for (const chunk of pyqChunks) {
  const buf = fs.readFileSync(path.join(distAssetsDir, chunk));
  const gz = zlib.gzipSync(buf).length;
  if (gz > MAX_PYQ_CHUNK_GZIP_BYTES) {
    console.error(
      `PYQ BUDGET EXCEEDED: ${chunk} gzip=${(gz / 1024).toFixed(2)} kB > 450 kB`
    );
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}

console.log(`Bundle budget checks passed (${pyqChunks.length} subject-split PYQ chunks verified).`);
