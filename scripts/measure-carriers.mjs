#!/usr/bin/env node
// Measures what POST /rest/shipping/orders answers for one order: which
// carriers, with which fields and types. The shop picks the cheapest carrier
// with proof of delivery from this answer (src/lib/catalog/bigbuy/ordering.ts,
// pickCarrier); the first live order found none (2026-12-07), and the shape
// of the answer was never measured.
//
// Run by the owner (the token lives in .env, which Claude may not read):
//
//   node --env-file=.env scripts/measure-carriers.mjs S1234567            one of that product
//   node --env-file=.env scripts/measure-carriers.mjs S1234567:2 S7654321 more products
//
// Safety: production only, read-only — one POST to shipping/orders, which
// computes a cost and creates nothing, and GET shipping/carriers; never an /order/ call. Sent to the
// company's own postcode (given by the owner, 2026-10-05), not a customer's.
// Output: carriers, fields and types on stdout; no token, no personal data.

const PRODUCTION = 'https://api.bigbuy.eu';
const token = process.env.SUPPLIER_API_TOKEN ?? '';
const baseUrl = (process.env.SUPPLIER_BASE_URL ?? '').replace(/\/+$/, '');
if (!token) { console.error('SUPPLIER_API_TOKEN is empty (run with --env-file=.env)'); process.exit(1); }
if (baseUrl !== PRODUCTION) { console.error(`SUPPLIER_BASE_URL must be ${PRODUCTION}: the sandbox has no catalog and no carriers (GEMETEN 2026-10-05)`); process.exit(1); }

const products = process.argv.slice(2).map((arg) => {
  const m = /^([A-Za-z0-9-]{1,40})(?::(\d{1,3}))?$/.exec(arg);
  if (!m) { console.error(`Not a product: ${arg} (expected e.g. S1234567 or S1234567:2)`); process.exit(1); }
  return { reference: m[1], quantity: Number(m[2] ?? 1) };
});
if (!products.length) { console.error('Give at least one product reference, e.g. S1234567'); process.exit(1); }

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
// Long lists (excluded products, categories): the length and the first few, not all of them.
const show = (v) => (Array.isArray(v) && v.length > 3 ? `${JSON.stringify(v.slice(0, 3))}… (array, ${v.length})` : `${JSON.stringify(v)} (${typeOf(v)})`);

const body = { order: { delivery: { isoCountry: 'nl', postCode: '6846XX' }, products } };
const started = Date.now();
const res = await fetch(`${baseUrl}/rest/shipping/orders.json`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(60000),
});
const text = await res.text();
console.log(`POST shipping/orders (${products.map((p) => `${p.reference}×${p.quantity}`).join(', ')}, naar NL 6846XX): HTTP ${res.status}, ${text.length} bytes, ${Date.now() - started} ms`);

let json;
try { json = JSON.parse(text); } catch { console.log(`Geen JSON. Eerste 300 tekens: ${text.slice(0, 300)}`); process.exit(1); }
console.log(`Bovenste laag: ${typeOf(json)}${Array.isArray(json) ? ` met ${json.length} element(en)` : ` met velden ${Object.keys(json ?? {}).join(', ')}`}`);

const groups = Array.isArray(json) ? json : [json];
groups.forEach((g, i) => {
  console.log(`\nGroep ${i}: velden ${Object.keys(g ?? {}).join(', ') || '-'}`);
  const options = Array.isArray(g?.shippingOptions) ? g.shippingOptions : [];
  if (!options.length) console.log('  geen shippingOptions');
  options.forEach((o, j) => {
    const s = o?.shippingService ?? {};
    console.log(`  Optie ${j}: velden ${Object.keys(o ?? {}).join(', ')}`);
    console.log(`    cost ${show(o?.cost)}, weight ${show(o?.weight)}`);
    console.log(`    shippingService: ${Object.keys(s).map((k) => `${k}=${show(s[k])}`).join(', ') || '-'}`);
  });
});

// ---------------------------------------------------------------- the carriers list: where `pod` lives
// shipping/orders has no `pod` (GEMETEN 2026-12-07); GET /rest/shipping/carriers has it per
// shipping service (doc.json CarrierDoc → ShippingServiceDoc). Shown: does an id from above
// come back here, and with which `pod`. 1 a second (GEDOCUMENTEERD): wait a moment first.
await new Promise((r) => setTimeout(r, 1500));
const offered = new Set(groups.flatMap((g) => (Array.isArray(g?.shippingOptions) ? g.shippingOptions : [])).map((o) => String(o?.shippingService?.id ?? '')));
const res2 = await fetch(`${baseUrl}/rest/shipping/carriers.json`, {
  headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  signal: AbortSignal.timeout(60000),
});
const text2 = await res2.text();
console.log(`\nGET shipping/carriers: HTTP ${res2.status}, ${text2.length} bytes`);
let carriers;
try { carriers = JSON.parse(text2); } catch { console.log(`Geen JSON. Eerste 300 tekens: ${text2.slice(0, 300)}`); process.exit(1); }
if (!Array.isArray(carriers)) { console.log(`Geen lijst: ${typeOf(carriers)}`); process.exit(1); }
for (const c of carriers) {
  const countries = Array.isArray(c?.shippingCountries) ? c.shippingCountries : [];
  const toNl = countries.some((x) => String(x?.isoCode ?? x?.iso ?? x?.isoCountry ?? x ?? '').toLowerCase() === 'nl');
  console.log(`Vervoerder id=${show(c?.id)} name=${show(c?.name)}, ${countries.length} landen${toNl ? ' (NL erbij)' : ''}${countries[0] ? `, landvelden: ${Object.keys(countries[0]).join(', ')}` : ''}`);
  for (const s of Array.isArray(c?.shippingServices) ? c.shippingServices : []) {
    const mark = offered.has(String(s?.id)) ? '  ← zit in het antwoord hierboven' : '';
    console.log(`  dienst ${Object.keys(s ?? {}).filter((k) => !/^excluded/.test(k)).map((k) => `${k}=${show(s[k])}`).join(', ')}${mark}`);
  }
}
