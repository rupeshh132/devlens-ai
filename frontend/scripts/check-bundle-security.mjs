import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_ASSETS = path.resolve(__dirname, '..', 'dist', 'assets');

if (!fs.existsSync(DIST_ASSETS)) {
  console.error(`Bundle security check failed: missing ${DIST_ASSETS}`);
  process.exit(1);
}

const jsFiles = fs.readdirSync(DIST_ASSETS).filter((f) => f.endsWith('.js'));

const forbiddenChunkNames = [
  /pyqVaultLoader/i,
  /class\d+_(sci|math|sst|phy|chem|bio|eng|pyq)/i,
  /(sci|math|sst|phy|chem|bio|eng|hindi)_batch\d+/i,
  /(jee_main|jee_advanced|neet)_pyq/i,
];

const forbiddenBundlePatterns = [
  { name: 'seed_correct_option_literal', regex: /\bcorrectOption\s*:\s*["'`][A-Da-d1-4]["'`](?!\s*,\s*correctOptionLabel\b)/ },
  { name: 'seed_step_marking_literal', regex: /\bstepMarking\s*:\s*\[\s*\{/ },
  { name: 'seed_examiner_tip_literal', regex: /\bexaminerTip\s*:\s*["'`]/ },
  { name: 'seed_common_pitfall_literal', regex: /\bcommonPitfall\s*:\s*["'`]/ },
  { name: 'bundled_pyq_paper_id', regex: /["'`](cbse-c\d+|kvs-c\d+|oswal-c\d+|jee-main-\d{4}|jee-adv-\d{4}|neet-ug-\d{4})-[a-z0-9-]+["'`]/i },
];

const violations = [];

for (const file of jsFiles) {
  for (const chunkRx of forbiddenChunkNames) {
    if (chunkRx.test(file)) {
      violations.push(`Forbidden PYQ seed chunk emitted: ${file}`);
    }
  }
  const content = fs.readFileSync(path.join(DIST_ASSETS, file), 'utf8');
  for (const rule of forbiddenBundlePatterns) {
    const match = rule.regex.exec(content);
    if (match) {
      violations.push(`Forbidden pattern (${rule.name}) found in ${file}: ${match[0].slice(0, 60)}`);
    }
  }
}

if (violations.length > 0) {
  console.error('BUNDLE SECURITY CHECK FAILED:');
  for (const v of violations) console.error('  -', v);
  process.exit(1);
}

console.log(`Bundle security check passed: scanned ${jsFiles.length} JS chunks in dist/assets — 0 PYQ seed chunks or answer literals found.`);
