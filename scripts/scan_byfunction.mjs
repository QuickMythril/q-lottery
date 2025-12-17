#!/usr/bin/env node
const DEFAULT_BASE = 'http://localhost:12391';
const DEFAULT_HASH = 'GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9';
const DEFAULT_LIMIT = 1000;

function parseArgs(argv) {
  const args = {
    base: DEFAULT_BASE,
    hash: DEFAULT_HASH,
    limit: DEFAULT_LIMIT,
  };

  for (let i = 0; i < argv.length; i++) {
    const it = argv[i];
    if (it === '--help' || it === '-h') {
      args.help = true;
      continue;
    }
    if (it === '--base' && argv[i + 1]) {
      args.base = argv[++i];
      continue;
    }
    if ((it === '--hash' || it === '--codehash') && argv[i + 1]) {
      args.hash = argv[++i];
      continue;
    }
    if (it === '--limit' && argv[i + 1]) {
      args.limit = Number(argv[++i]);
      continue;
    }
  }

  return args;
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return await res.json();
  return JSON.parse(await res.text());
}

async function run() {
  const { base, hash, limit, help } = parseArgs(process.argv.slice(2));
  if (help) {
    console.log(
      [
        'Usage: node scripts/scan_byfunction.mjs [--base <url>] [--hash <codeHash>] [--limit <n>]',
        '',
        `Defaults:`,
        `  --base  ${DEFAULT_BASE}`,
        `  --hash  ${DEFAULT_HASH}`,
        `  --limit ${DEFAULT_LIMIT}`,
      ].join('\n'),
    );
    return;
  }

  let arr = [];
  try {
    arr = await getJson(`${base}/at/byfunction/${hash}`);
  } catch (e) {
    try {
      arr = await getJson(`${base}/at/byfunction/${hash}?limit=${limit}`);
    } catch (e2) {
      console.error('Fetch failed:', e2.message);
      process.exit(1);
    }
  }
  console.log('byfunction count:', Array.isArray(arr) ? arr.length : 0);
  if (Array.isArray(arr)) {
    for (const it of arr.slice(0, 10)) {
      const status = it.hadFatalError
        ? 'failed'
        : it.isFinished
          ? 'ended'
          : it.isSleeping
            ? 'open'
            : 'paying';
      console.log('-', it.ATAddress, status);
    }
  }
}
run();
