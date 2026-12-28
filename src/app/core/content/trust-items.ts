export type TrustItemKind = 'general' | 'registration' | 'certification';

export interface TrustItem {
  readonly id: string;
  readonly claim: string;
  readonly kind: TrustItemKind;
  readonly confirmed: boolean;
  readonly evidence?: string;
  readonly stat?: string;
  readonly caption?: string;
}

export const trustItems: readonly TrustItem[] = [
  {
    id: '3-anos',
    claim: '3+ años',
    kind: 'general',
    confirmed: true,
    stat: '3+',
    caption: 'años',
  },
  {
    id: 'cobertura-en-todo-mexico',
    claim: 'Cobertura en todo México',
    kind: 'general',
    confirmed: true,
    stat: 'México',
    caption: 'Cobertura en todo',
  },
  {
    id: 'nom-001-sede-2012',
    claim: 'NOM-001-SEDE-2012',
    kind: 'general',
    confirmed: false,
  },
];

const fields = new Set(['id', 'claim', 'kind', 'confirmed', 'evidence', 'stat', 'caption']);
const kinds = new Set<TrustItemKind>(['general', 'registration', 'certification']);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function text(value: unknown): value is string {
  return typeof value === 'string' && /\S/.test(value);
}

function fail(id: unknown, field: string): never {
  throw new Error(`Trust item ${typeof id === 'string' && id ? id : '<unknown>'}: ${field}`);
}

export function validateTrustItems(docs: readonly TrustItem[]): readonly TrustItem[] {
  if (!Array.isArray(docs)) throw new Error('Trust items: expected an array');
  const ids = new Set<string>();
  for (const item of docs) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(undefined, 'item');
    const record = item as unknown as Record<string, unknown>;
    const id = record['id'];
    if (typeof id !== 'string' || !slug.test(id)) fail(id, 'id');
    if (ids.has(id)) fail(id, 'id (duplicate)');
    ids.add(id);
    for (const field of Object.keys(record)) {
      if (!fields.has(field)) fail(id, field);
    }
    if (!text(record['claim'])) fail(id, 'claim');
    if (typeof record['kind'] !== 'string' || !kinds.has(record['kind'] as TrustItemKind))
      fail(id, 'kind');
    if (typeof record['confirmed'] !== 'boolean') fail(id, 'confirmed');
    if (record['evidence'] !== undefined && !text(record['evidence'])) fail(id, 'evidence');
    if (record['kind'] !== 'general' && !text(record['evidence'])) fail(id, 'evidence');
    for (const field of ['stat', 'caption']) {
      if (record[field] !== undefined && !text(record[field])) fail(id, field);
    }
  }
  return docs;
}

export function resolveTrustItems(docs: readonly TrustItem[] = trustItems): readonly TrustItem[] {
  return validateTrustItems(docs).filter((item) => item.confirmed);
}

export const confirmedTrustItems: readonly TrustItem[] = resolveTrustItems(trustItems);
