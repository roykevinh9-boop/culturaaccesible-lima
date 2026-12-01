/** Cada condición se cuenta dentro de una función, con su estado efectivo de la API. */
export function catalogInsights(items) {
  const states = { DISPONIBLE: 0, NO_DISPONIBLE: 0, NO_CONFIRMADO: 0 };
  const categories = new Map();
  const districts = new Map();
  let free = 0;
  let unknownPrice = 0;
  for (const item of items) {
    categories.set(item.category, (categories.get(item.category) || 0) + 1);
    districts.set(item.district, (districts.get(item.district) || 0) + 1);
    if (item.official_price === null) unknownPrice++;
    else if (Number(item.official_price) === 0) free++;
    for (const condition of item.conditions) {
      const state = Object.hasOwn(states, condition.state) ? condition.state : 'NO_CONFIRMADO';
      states[state]++;
    }
  }
  const ordered = values => [...values.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
  return { total: items.length, free, unknownPrice, states,
    categories: ordered(categories), districts: ordered(districts) };
}
