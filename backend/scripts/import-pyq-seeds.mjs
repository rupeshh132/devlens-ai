#!/usr/bin/env node
/**
 * Idempotent PYQ seed converter & importer for PrepLens (Release 3).
 *
 * Defaults:
 *   - --dry-run is ON by default (no DB writes unless --apply is passed).
 *   - Insert-only by default (ON CONFLICT (id) DO NOTHING); pass --update for DO UPDATE.
 *   - Deterministic UUIDv3 (MD5) matching Java's UUID.nameUUIDFromBytes(UTF-8).
 *
 * Usage:
 *   node backend/scripts/import-pyq-seeds.mjs [--dry-run] [--sql out.sql] [--apply] [--update]
 *   node backend/scripts/import-pyq-seeds.mjs --test-uuid "paper:class 10|science|2024|31/1/1"
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const PYQ_DIR = path.join(REPO_ROOT, 'frontend', 'src', 'data', 'pyqs');

/**
 * Computes RFC 4122 UUIDv3 (MD5) identical to Java's UUID.nameUUIDFromBytes(byte[]).
 */
export function uuidV3FromString(input) {
  const hash = crypto.createHash('md5').update(Buffer.from(input, 'utf8')).digest();
  hash[6] = (hash[6] & 0x0f) | 0x30; // version 3
  hash[8] = (hash[8] & 0x3f) | 0x80; // IETF variant
  const hex = hash.toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

export function paperNaturalKey(paper) {
  const cls = String(paper.targetClass || '').trim().toLowerCase();
  const subj = String(paper.subject || '').trim().toLowerCase();
  const yr = paper.year != null ? String(paper.year) : '0';
  const code = String(paper.paperCode || paper.title || '').trim().toLowerCase();
  return `paper:${cls}|${subj}|${yr}|${code}`;
}

export function questionNaturalKey(paperId, qNum) {
  return `question:${paperId}|${qNum}`;
}

function collectTsFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
      files.push(...collectTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      if (entry.name === 'pyqVaultLoader.ts' || entry.name.endsWith('_pyq.ts')) continue;
      files.push(full);
    }
  }
  return files.sort();
}

function extractPapersFromTs(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (!raw.includes('export const ') || !raw.includes('PyqPaper[]')) {
    return [];
  }
  // Strip TS imports and type annotations so the object literals evaluate cleanly in a sandboxed VM.
  const cleaned = raw
    .replace(/^\s*import\s+[\s\S]*?;\s*$/gm, '')
    .replace(/export\s+const\s+(\w+)\s*:\s*PyqPaper\[\]\s*=/g, 'globalThis.__PAPERS__ =')
    .replace(/\s+as\s+const\b/g, '');

  const sandbox = { globalThis: {} };
  vm.createContext(sandbox);
  vm.runInContext(cleaned, sandbox, { filename: filePath, timeout: 2000 });
  return Array.isArray(sandbox.globalThis.__PAPERS__) ? sandbox.globalThis.__PAPERS__ : [];
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  const s = String(val).replace(/'/g, "''");
  return `'${s}'`;
}

function buildSqlStatements(papers, { update = false } = {}) {
  const stmts = [];
  for (const p of papers) {
    const paperKey = paperNaturalKey(p);
    const paperId = uuidV3FromString(paperKey);
    const instructionsJson = JSON.stringify(Array.isArray(p.generalInstructions) ? p.generalInstructions : []);
    const conflictPaper = update
      ? `ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  target_class = EXCLUDED.target_class,
  subject = EXCLUDED.subject,
  year = EXCLUDED.year,
  paper_type = EXCLUDED.paper_type,
  paper_code = EXCLUDED.paper_code,
  total_marks = EXCLUDED.total_marks,
  duration_mins = EXCLUDED.duration_mins,
  difficulty = EXCLUDED.difficulty,
  is_free = EXCLUDED.is_free,
  total_questions = EXCLUDED.total_questions,
  general_instructions = EXCLUDED.general_instructions`
      : 'ON CONFLICT (id) DO NOTHING';

    stmts.push(`INSERT INTO learn_pyq_papers (id, title, target_class, subject, year, paper_type, paper_code, total_marks, duration_mins, difficulty, is_free, total_questions, general_instructions)
VALUES (${sqlLiteral(paperId)}, ${sqlLiteral(p.title)}, ${sqlLiteral(p.targetClass)}, ${sqlLiteral(p.subject)}, ${sqlLiteral(p.year ?? 2024)}, ${sqlLiteral(p.paperType ?? 'BOARD_EXAM')}, ${sqlLiteral(p.paperCode ?? null)}, ${sqlLiteral(p.totalMarks ?? 80)}, ${sqlLiteral(p.durationMins ?? 180)}, ${sqlLiteral(p.difficulty ?? 'MODERATE')}, ${sqlLiteral(Boolean(p.isFree))}, ${sqlLiteral(p.totalQuestions ?? (p.questions?.length || 0))}, ${sqlLiteral(instructionsJson)})
${conflictPaper};`);

    const questions = Array.isArray(p.questions) ? p.questions : [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const qNum = q.qNum ?? i + 1;
      const qId = uuidV3FromString(questionNaturalKey(paperId, qNum));
      const optionsJson = q.options ? JSON.stringify(q.options) : null;
      const stepJson = q.stepMarking ? JSON.stringify(q.stepMarking) : null;
      const conflictQ = update
        ? `ON CONFLICT (id) DO UPDATE SET
  section = EXCLUDED.section,
  marks = EXCLUDED.marks,
  topic = EXCLUDED.topic,
  question_text = EXCLUDED.question_text,
  options_json = EXCLUDED.options_json,
  correct_option = EXCLUDED.correct_option,
  model_answer = EXCLUDED.model_answer,
  step_marking_json = EXCLUDED.step_marking_json,
  examiner_tip = EXCLUDED.examiner_tip,
  common_pitfall = EXCLUDED.common_pitfall`
        : 'ON CONFLICT (id) DO NOTHING';

      stmts.push(`INSERT INTO learn_pyq_questions (id, paper_id, q_num, section, marks, topic, question_text, options_json, correct_option, model_answer, step_marking_json, examiner_tip, common_pitfall)
VALUES (${sqlLiteral(qId)}, ${sqlLiteral(paperId)}, ${sqlLiteral(qNum)}, ${sqlLiteral(q.section ?? 'A')}, ${sqlLiteral(q.marks ?? 1)}, ${sqlLiteral(q.topic ?? null)}, ${sqlLiteral(q.questionText ?? '')}, ${sqlLiteral(optionsJson)}, ${sqlLiteral(q.correctOption ?? null)}, ${sqlLiteral(q.modelAnswer ?? null)}, ${sqlLiteral(stepJson)}, ${sqlLiteral(q.examinerTip ?? null)}, ${sqlLiteral(q.commonPitfall ?? null)})
${conflictQ};`);
    }
  }
  return stmts;
}

function main() {
  const args = process.argv.slice(2);
  const testUuidIdx = args.indexOf('--test-uuid');
  if (testUuidIdx !== -1) {
    const input = args[testUuidIdx + 1] ?? '';
    process.stdout.write(uuidV3FromString(input));
    return;
  }

  const update = args.includes('--update');
  const apply = args.includes('--apply');
  const dryRun = !apply || args.includes('--dry-run');
  const sqlIdx = args.indexOf('--sql');
  const sqlOutPath = sqlIdx !== -1 ? args[sqlIdx + 1] : null;

  if (!fs.existsSync(PYQ_DIR)) {
    console.error(`PYQ directory not found: ${PYQ_DIR}`);
    process.exit(1);
  }

  const files = collectTsFiles(PYQ_DIR);
  const allPapers = [];
  const seenKeys = new Map();
  let duplicateKeys = 0;

  for (const file of files) {
    try {
      const papers = extractPapersFromTs(file);
      for (const p of papers) {
        const key = paperNaturalKey(p);
        if (seenKeys.has(key)) {
          duplicateKeys++;
        } else {
          seenKeys.set(key, path.relative(REPO_ROOT, file));
        }
        allPapers.push(p);
      }
    } catch (err) {
      console.error(`Failed parsing ${path.relative(REPO_ROOT, file)}: ${err.message}`);
    }
  }

  const totalQuestions = allPapers.reduce((acc, p) => acc + (Array.isArray(p.questions) ? p.questions.length : 0), 0);
  const freePapers = allPapers.filter((p) => Boolean(p.isFree)).length;
  const paidPapers = allPapers.length - freePapers;

  console.log(JSON.stringify({
    mode: dryRun ? 'DRY_RUN' : 'APPLY',
    conflictPolicy: update ? 'ON CONFLICT DO UPDATE' : 'ON CONFLICT DO NOTHING',
    filesScanned: files.length,
    papersParsed: allPapers.length,
    freePapers,
    paidPapers,
    totalQuestions,
    duplicateNaturalKeys: duplicateKeys,
  }, null, 2));

  if (sqlOutPath) {
    const stmts = buildSqlStatements(allPapers, { update });
    fs.writeFileSync(sqlOutPath, stmts.join('\n\n') + '\n', 'utf8');
    console.log(`Wrote ${stmts.length} SQL statements to ${sqlOutPath}`);
  }

  if (apply) {
    console.error('--apply DB execution is intentionally disabled in this script; use --sql <file> with psql against localhost:5433 after review.');
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
