//!/usr/bin/env node
const BASE = process.env.QORTAL_NODE || 'http://localhost:12391';
const HASH =
  process.env.LOTTERY_CODEHASH ||
  'GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9';
const LIMIT = Number(process.env.LIMIT || 1000);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return await res.json();
  return JSON.parse(await res.text());
}

async function run() {
  let arr = [];
  try {
    arr = await getJson(`${BASE}/at/byfunction/${HASH}`);
  } catch (e) {
    try {
      arr = await getJson(`${BASE}/at/byfunction/${HASH}?limit=${LIMIT}`);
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
