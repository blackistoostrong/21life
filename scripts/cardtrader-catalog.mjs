// Adapter for the CardVisor price service. Only public marketplace identifiers are cached.
const day = 86_400_000;
const indices = new WeakMap();
const pending = new Map();

function index(rows) {
  if (indices.has(rows)) return indices.get(rows);
  const byId = new Map();
  function add(key, row) {
    if (!byId.has(key)) byId.set(key, new Map());
    byId.get(key).set(row.id, row);
  }
  for (const row of rows) {
    if (row.scryfall_id) add(row.scryfall_id, row);
    for (const id of row.card_market_ids ?? []) add('cm:' + id, row);
  }
  indices.set(rows, byId);
  return byId;
}

async function catalog(ct, path) {
  if (!pending.has(path)) {
    pending.set(path, ct(path, day).then(r => r.data).finally(() => pending.delete(path)));
  }
  return pending.get(path);
}

export async function resolveBlueprint(ct, {id, set, cm}) {
  const all = (await catalog(ct, 'expansions')).filter(e => e.game_id === 1);
  const base = all.filter(e => e.code?.toLowerCase() === set);
  if (base.length !== 1) return null;
  const variants = all.filter(e => e.id !== base[0].id &&
    e.name.startsWith(base[0].name + ' ') &&
    ['c'+set, 'td'+set, 'd'+set, set+'h'].includes(e.code?.toLowerCase()));
  const fallback = new Map();
  for (const e of [...base, ...variants]) {
    const rows = await catalog(ct, 'blueprints/export?expansion_id=' + e.id);
    const lookup = index(rows);
    const exact = lookup.get(id);
    const byMarket = cm && lookup.get('cm:' + Number(cm));
    if (exact?.size) {
      const matches = [...exact.values()].filter(b => !cm || !b.card_market_ids?.length ||
        b.card_market_ids.some(v => Number(v) === Number(cm)));
      return matches.length === 1 ? matches[0] : null;
    }
    if (byMarket) for (const [key, row] of byMarket) fallback.set(key,row);
  }
  return fallback.size === 1 ? fallback.values().next().value : null;
}
