import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import schema from '../schemas/nosotros.schema.json';
import { nosotros, resolveNosotros, type NosotrosContent } from './nosotros.content';

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);

function clone(): NosotrosContent {
  return JSON.parse(JSON.stringify(nosotros)) as NosotrosContent;
}

function fields(data: unknown): string {
  validate(data);
  return JSON.stringify(validate.errors);
}

describe('Nosotros content (5.1)', () => {
  it('validates launch content and its editorial mirror (5.1-AC-01)', () => {
    expect(validate(nosotros), fields(nosotros)).toBe(true);
    const editorial = readFileSync('content/nosotros.md', 'utf8');
    const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(editorial)?.[1] ?? '';
    expect(parse(frontmatter)).toEqual(nosotros);
    expect(nosotros.values.map(({ name }) => name)).toEqual([
      'Excelencia',
      'Seguridad',
      'Integridad',
      'Compromiso',
      'Colaboración',
      'Adaptabilidad',
    ]);
    for (const value of nosotros.values) {
      expect(value.description.trim().length).toBeGreaterThan(0);
    }
    expect(nosotros.id).toBe('nosotros');
    expect(nosotros.philosophy).toMatch(/seguridad/i);
    expect(nosotros.mission).toMatch(/soluciones eléctricas/i);
    expect(nosotros.vision).toMatch(/futuro/i);
  });

  it('rejects unsupported superlatives and brand casing in published text (5.1-AC-01)', () => {
    for (const phrase of [
      'los mejores',
      'las mejores',
      'líderes',
      'Somos LÍDERES',
      'los más altos estándares',
      'el más alto estándar',
      'superar expectativas',
      'superar las expectativas',
      'superar sus expectativas',
      'KVA',
      'kVa',
      'KvA',
      'KVa',
    ]) {
      const data = clone();
      const changed = {
        ...data,
        values: [{ ...data.values[0], description: `Nuestra promesa: ${phrase}.` }],
      };
      expect(() => resolveNosotros(changed), phrase).toThrow(/nosotros.*values\.0\.description/i);
      expect(validate(changed), phrase).toBe(false);
      expect(fields(changed), phrase).toMatch(/values\/0\/description/);
    }
    expect(resolveNosotros(nosotros)).toBe(nosotros);
    expect(() =>
      resolveNosotros({ ...nosotros, philosophy: 'En kVA cuidamos la seguridad.' }),
    ).not.toThrow();
  });

  it('keeps absence explicit and accepts content-only additions/removals (5.1-AC-03/04)', () => {
    expect(resolveNosotros(null)).toBeNull();
    expect(resolveNosotros()).toBe(nosotros);
    let data = clone();
    data = {
      ...data,
      values: [data.values[0], { name: 'Responsabilidad', description: 'Cuidamos lo acordado.' }],
    };
    expect(resolveNosotros(data)).toBe(data);
    expect(validate(data), fields(data)).toBe(true);
    data = { ...data, values: [] };
    expect(validate(data)).toBe(false);
    expect(fields(data)).toMatch(/values/);
  });

  it('reports item and field for invalid content and duplicate values', () => {
    const invalid = {
      ...clone(),
      values: [nosotros.values[0], { name: ' ', description: '' }],
    };
    expect(validate(invalid)).toBe(false);
    expect(fields(invalid)).toMatch(/values\/1\/name/);
    expect(fields(invalid)).toMatch(/values\/1\/description/);
    expect(() =>
      resolveNosotros({
        ...nosotros,
        values: [nosotros.values[0], { ...nosotros.values[0], description: 'Otra descripción.' }],
      }),
    ).toThrow(/nosotros.*values\.1\.name/i);
    expect(() =>
      resolveNosotros({
        ...nosotros,
        values: [
          nosotros.values[4],
          { name: 'Colaboracio\u0301n', description: 'Otra descripción.' },
        ],
      }),
    ).toThrow(/nosotros.*values\.1\.name/i);
    expect(() => resolveNosotros({ ...nosotros, values: [] })).toThrow(/nosotros.*values/i);
    expect(() => resolveNosotros({ ...nosotros, philosophy: ' ' })).toThrow(
      /nosotros.*philosophy/i,
    );
    expect(() =>
      resolveNosotros({ ...nosotros, values: [{ name: ' ', description: 'Texto' }] }),
    ).toThrow(/nosotros.*values\.0\.name/i);
  });

  it.each([
    'philosophy',
    'mission',
    'vision',
    'philosophyHeading',
    'essenceHeading',
    'missionHeading',
    'visionHeading',
    'valuesHeading',
  ])('rejects a blank %s field', (key) => {
    const data = { ...clone(), [key]: ' ' };
    expect(validate(data)).toBe(false);
    expect(fields(data)).toContain(key);
  });

  it('rejects the wrong id and extra fields', () => {
    expect(validate({ ...nosotros, id: 'otro' })).toBe(false);
    expect(fields({ ...nosotros, id: 'otro' })).toMatch(/id/);
    expect(validate({ ...nosotros, unexpected: true })).toBe(false);
    expect(fields({ ...nosotros, unexpected: true })).toMatch(/unexpected|additional/i);
  });
});
