import Ajv2020 from 'ajv/dist/2020';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import trustSchema from '../schemas/trust-item.schema.json';
import {
  confirmedTrustItems,
  resolveTrustItems,
  trustItems,
  validateTrustItems,
  type TrustItem,
} from './trust.content';

const validate = new Ajv2020({ allErrors: true, strict: true }).compile(trustSchema);

function clone(): Record<string, unknown> {
  return { ...trustItems[0] };
}

function fixture(overrides: Record<string, unknown> = {}): TrustItem {
  return { ...trustItems[0], ...overrides } as TrustItem;
}

describe('Trust content (5.2-AC-01)', () => {
  it('validates three launch documents in order with exact editorial and slug parity', () => {
    expect(trustItems.map((item) => item.id)).toEqual([
      '3-anos',
      'cobertura-en-todo-mexico',
      'nom-001-sede-2012',
    ]);
    expect(readdirSync('content/trust').sort()).toEqual(
      trustItems.map((item) => `${item.id}.md`).sort(),
    );
    for (const item of trustItems) {
      const editorial = readFileSync(`content/trust/${item.id}.md`, 'utf8');
      const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(editorial)?.[1] ?? '';
      expect(parse(frontmatter), item.id).toEqual(item);
      expect(validate(item), `${item.id}: ${JSON.stringify(validate.errors)}`).toBe(true);
    }
    expect(validateTrustItems(trustItems)).toBe(trustItems);
    expect(trustItems.map((item) => item.confirmed)).toEqual([true, true, false]);
    expect(trustItems.every((item) => item.evidence === undefined)).toBe(true);
  });

  it('publishes only confirmed items in supplied order, including an explicit empty list', () => {
    expect(confirmedTrustItems).toEqual([trustItems[0], trustItems[1]]);
    expect(resolveTrustItems().map((item) => item.id)).toEqual([
      '3-anos',
      'cobertura-en-todo-mexico',
    ]);
    expect(resolveTrustItems([])).toEqual([]);
    expect(resolveTrustItems([trustItems[2]])).toEqual([]);
    expect(resolveTrustItems([trustItems[1], trustItems[2], trustItems[0]])).toEqual([
      trustItems[1],
      trustItems[0],
    ]);
  });

  it.each(['registration', 'certification'])(
    'requires evidence for %s even when unconfirmed and accepts a supplied reference',
    (kind) => {
      for (const confirmed of [false, true]) {
        const item = fixture({ kind, confirmed, evidence: 'Registro editorial 42' });
        expect(validate(item), JSON.stringify(validate.errors)).toBe(true);
        expect(resolveTrustItems([item])).toEqual(confirmed ? [item] : []);
        for (const evidence of [undefined, '', '  ']) {
          const invalid = { ...item, evidence };
          expect(validate(invalid)).toBe(false);
          expect(JSON.stringify(validate.errors)).toContain('evidence');
          expect(() => resolveTrustItems([invalid])).toThrow(/3-anos.*evidence/);
        }
        const missing = clone();
        delete missing['evidence'];
        Object.assign(missing, { kind, confirmed });
        expect(validate(missing)).toBe(false);
        expect(() => resolveTrustItems([missing as unknown as TrustItem])).toThrow(
          /3-anos.*evidence/,
        );
      }
    },
  );

  it('accepts general items without evidence and rejects blank optional evidence', () => {
    const item = fixture({ evidence: 'Referencia editorial' });
    expect(validate(item)).toBe(true);
    expect(resolveTrustItems([item])).toEqual([item]);
    expect(validate(fixture({ evidence: undefined }))).toBe(true);
    expect(resolveTrustItems([fixture({ evidence: undefined })])).toEqual([
      fixture({ evidence: undefined }),
    ]);
    expect(validate(fixture({ evidence: ' ' }))).toBe(false);
    expect(() => resolveTrustItems([fixture({ evidence: ' ' })])).toThrow(/3-anos.*evidence/);
  });

  it.each<[string, (item: Record<string, unknown>) => void, RegExp]>([
    ['missing id', (item) => delete item['id'], /id/],
    ['invalid slug', (item) => (item['id'] = 'Bad ID'), /id/],
    ['blank claim', (item) => (item['claim'] = ' '), /claim/],
    ['missing claim', (item) => delete item['claim'], /claim/],
    ['wrong kind', (item) => (item['kind'] = 'unknown'), /kind/],
    ['missing kind', (item) => delete item['kind'], /kind/],
    ['missing confirmed', (item) => delete item['confirmed'], /confirmed/],
    ['wrong confirmed', (item) => (item['confirmed'] = 'true'), /confirmed/],
    ['wrong field', (item) => (item['unexpected'] = true), /unexpected|additional/i],
    ['blank stat', (item) => (item['stat'] = ' '), /stat/],
    ['blank caption', (item) => (item['caption'] = ' '), /caption/],
  ])('rejects %s naming the item and field', (_name, change, field) => {
    const item = clone();
    change(item);
    expect(validate(item)).toBe(false);
    expect(JSON.stringify(validate.errors)).toMatch(field);
    expect(() => resolveTrustItems([item as unknown as TrustItem])).toThrow(field);
    expect(() => resolveTrustItems([item as unknown as TrustItem])).toThrow(/Trust item/);
  });

  it('rejects duplicate slugs before publication, even when a duplicate is unconfirmed', () => {
    expect(() => resolveTrustItems([trustItems[0], fixture({ confirmed: false })])).toThrow(
      /3-anos.*id.*duplicate/,
    );
  });
});
