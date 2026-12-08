#!/usr/bin/env node
// Compiles the open-data Dutch lexical databases (FrequencyWords + OpenTaal + Wiktionary + FreeDict + Tatoeba)
// into a single compressed offline lexicon pack (dutch-lexicon.json.gz) for instant startup.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Use a temporary DATA_DIR so building the pack doesn't touch local dev data
if (!process.env.DATA_DIR) {
  process.env.DATA_DIR = path.join(__dirname, '..', 'data', '.lexicon-build');
}

const { buildLexiconEntries } = require('../src/import');

async function main() {
  const outPath = process.argv[2] || path.join(__dirname, '..', 'dutch-lexicon.json.gz');
  const words = await buildLexiconEntries(msg => console.log('[lexicon]', msg));
  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    count: words.length,
    sources: ['FrequencyWords/nl_50k', 'OpenTaal', 'Wiktionary/kaikki.org', 'FreeDict/nld-eng'],
    words,
  };
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(payload), 'utf8'), { level: 9 });
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, gz);
  console.log(`Wrote ${words.length} words to ${outPath} (${(gz.length / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
