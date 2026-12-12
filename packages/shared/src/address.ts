/** Normalización de direcciones colombianas para el buscador. */

const VIA_ALWAYS: Record<string, string> = {
  calle: 'Calle',
  carrera: 'Carrera',
  avenida: 'Avenida',
  av: 'Avenida',
  avda: 'Avenida',
  diagonal: 'Diagonal',
  transversal: 'Transversal',
  manzana: 'Manzana',
};

/** Abreviaturas que solo cuentan como vía si van seguidas de un número (no afectan nombres de negocios). */
const VIA_BEFORE_NUMBER: Record<string, string> = {
  c: 'Calle',
  cl: 'Calle',
  cll: 'Calle',
  k: 'Carrera',
  kr: 'Carrera',
  kra: 'Carrera',
  cr: 'Carrera',
  cra: 'Carrera',
  dg: 'Diagonal',
  diag: 'Diagonal',
  tv: 'Transversal',
  tr: 'Transversal',
  transv: 'Transversal',
  mz: 'Manzana',
  manz: 'Manzana',
};

const NUMBER_SIGNS = new Set(['#', 'no', 'nro', 'num', 'numero']);
const PLATE = /^\d+[a-z]?(bis)?$/;
/** Van después del número de la vía o de la placa: Calle 15 Sur, Carrera 10 Este. */
const QUALIFIERS = new Set(['sur', 'este']);

/** Minúsculas, sin tildes, sin puntuación y con espacios simples. Sirve para comparar textos. */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim();
}

export interface NormalizedAddressQuery {
  /** Consulta limpia para enviar al buscador. */
  query: string;
  /** True si parece una dirección con nomenclatura (Calle 15 # 12-30). */
  isAddress: boolean;
  /** Consultas más generales para reintentar si no hay resultados (sin placa, solo la vía). */
  fallbacks: string[];
}

const formatPlate = (n: string) => {
  const [num = '', qualifier] = n.split(' ');
  const base = num.replace(/bis$/, '').toUpperCase() + (num.endsWith('bis') ? ' Bis' : '');
  return qualifier ? `${base} ${qualifier[0]!.toUpperCase()}${qualifier.slice(1)}` : base;
};

/**
 * Traduce abreviaturas de vías y unifica la nomenclatura:
 * "cll 15 no 12 30", "cl 15 12-30" y "Calle 15 # 12-30" → "Calle 15 # 12-30".
 */
export function normalizeAddressQuery(input: string): NormalizedAddressQuery {
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/n[º°o]\.?\s*(?=\d)/g, ' # ')
    .replace(/#/g, ' # ')
    .replace(/(\d)\s*-\s*(\d)/g, '$1 $2')
    .replace(/(\d[a-z]?)\s+bis\b/g, '$1bis')
    .replace(/[^a-z0-9ñ#]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const tokens = cleaned.filter(
    (t, i) => !(NUMBER_SIGNS.has(t) && PLATE.test(cleaned[i + 1] ?? '')),
  );
  const first = tokens[0] ?? '';
  const second = tokens[1] ?? '';
  const via = VIA_ALWAYS[first] ?? (PLATE.test(second) ? VIA_BEFORE_NUMBER[first] : undefined);
  const numbers: string[] = [];
  let rest = via ? tokens.slice(1) : tokens;
  while (numbers.length < 3 && rest[0] && PLATE.test(rest[0])) {
    const qualified = rest[1] && QUALIFIERS.has(rest[1]);
    numbers.push(qualified ? `${rest[0]} ${rest[1]}` : rest[0]);
    rest = rest.slice(qualified ? 2 : 1);
  }
  const tail = rest.join(' ');

  if (numbers.length >= 2 || (via && numbers.length >= 1)) {
    const [main, cross, plate] = numbers.map(formatPlate);
    const head = [via, main].filter(Boolean).join(' ');
    const withCross = cross ? `${head} # ${cross}` : head;
    const full = plate ? `${withCross}-${plate}` : withCross;
    const withTail = (s: string) => [s, tail].filter(Boolean).join(' ');
    const fallbacks = [
      plate ? withTail(withCross) : null,
      cross && via ? withTail(head) : null,
    ].filter((s): s is string => Boolean(s));
    return { query: withTail(full), isAddress: true, fallbacks };
  }

  // Nombres de lugares o negocios: se envían tal cual (Google entiende tildes y mayúsculas).
  const query = via ? [via, ...tokens.slice(1)].join(' ') : input.trim().replace(/\s+/g, ' ');
  return { query, isAddress: false, fallbacks: [] };
}
