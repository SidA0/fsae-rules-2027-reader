import { readFile, writeFile } from 'node:fs/promises';

export const SOURCE = 'https://www.fsaeonline.com/Deadlines.aspx?seriesCode=FSAE';
const clean = html => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/\s+/g, ' ').trim();

export function parseDeadlines(html) {
  const table = html.match(/<table\b[^>]*id=["']deadline-table["'][^>]*>([\s\S]*?)<\/table>/i)?.[1];
  if (!table) throw new Error('Official deadline table was not found.');
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) => [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(([, cell]) => clean(cell))).filter(row => row.length);
  if (!rows.length || rows.some(row => row.length !== 5)) throw new Error('Official deadline table is empty or has changed columns.');
  const deadlines = rows.map(([label, competition, due, cancellation, gfr]) => {
    if (!/^\d{1,2}\/\d{1,2}\/20\d{2} \d{1,2}:\d{2}:\d{2} [AP]M$/.test(due) || !/^\d{1,2}\/\d{1,2}\/20\d{2} \d{1,2}:\d{2}:\d{2} [AP]M$/.test(cancellation) || !['Yes', 'No'].includes(gfr)) throw new Error(`Unexpected deadline row: ${label}`);
    return { label, competition, due, cancellation, gfr: gfr === 'Yes', required: /\[R\]/.test(label), dailyPenalty: /\*/.test(label) };
  });
  return deadlines;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/update-deadlines.mjs')) {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`Official deadline request failed: ${response.status}`);
  const deadlines = parseDeadlines(await response.text());
  // A short or wrong-season response should never replace a good published snapshot.
  const previous = JSON.parse(await readFile(new URL('./deadlines.json', import.meta.url), 'utf8').catch(() => '{"deadlines":[]}'));
  if (deadlines.length < Math.max(20, previous.deadlines.length) || !deadlines.some(row => /2027/.test(row.competition)) || !deadlines.some(row => row.competition === 'National')) throw new Error(`Suspicious deadline response (${deadlines.length} rows); snapshot unchanged.`);
  const payload = { source: SOURCE, fetchedAt: new Date().toISOString(), timezone: 'America/New_York', deadlines };
  await writeFile(new URL('./deadlines.json', import.meta.url), JSON.stringify(payload, null, 2) + '\n');
  console.log(`Saved ${deadlines.length} official deadlines.`);
}
