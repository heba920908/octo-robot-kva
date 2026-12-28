import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import schema from '../schemas/client.schema.json';
import {
  clients,
  resolveClientGroups,
  resolveProjectClient,
  validateClientGroupReferences,
  type ClientGroupId,
} from './clients.content';

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);
const ids = [
  'oficinas-gubernamentales',
  'grupo-accionario-attie',
  'clientes-varios',
  'inmobiliaria-goytia',
  'chr-construcciones',
] as const;
const names = [
  'Oficinas Gubernamentales',
  'Grupo Accionario Attie',
  'Clientes Varios',
  'Inmobiliaria Goytia',
  'CHR Construcciones',
];
const items = [
  ['Guadalajara', 'Morelia', 'Culiacán', 'Cd. Obregón', 'Toluca'],
  [
    'Corporativo',
    'Predio La Naranja',
    'Predio Calle 3',
    'Predio Naucalpan',
    'Radiatas',
    'Cidros',
    'Doña Rosa',
    'CBS',
  ],
  ['Site farmacéutica', 'Call center', 'Tiendas comerciales', 'Sucursales bancarias'],
  ['Corporativo', 'Torre Axis', 'Sucursal Satélite', 'Museos', 'Colegios', 'Departamentos'],
  ['Red Ambiental', 'Keyence', 'The Pool', 'Sulzer', 'NSC Asesores', 'YUME', 'KIA', 'Elanco'],
];

function clone(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(clients[0])) as Record<string, unknown>;
}

describe('client content (5.3)', () => {
  it('has all five brochure groups in editorial order, with exact item order and slugs', () => {
    expect(clients.map(({ id }) => id)).toEqual(ids);
    expect(clients.map(({ name }) => name)).toEqual(names);
    expect(clients.map(({ items }) => items)).toEqual(items);
    expect(clients.map(({ order }) => order)).toEqual([1, 2, 3, 4, 5]);
    expect(clients.map(({ permission }) => permission)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(resolveClientGroups(clients)).toEqual([]);
    expect(readdirSync('content/clients').sort()).toEqual(ids.map((id) => `${id}.md`).sort());
  });

  it('validates and mirrors each editorial group without serving unpermitted names', () => {
    for (const group of clients) {
      const source = readFileSync(`content/clients/${group.id}.md`, 'utf8');
      const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(source)?.[1] ?? '';
      const doc: unknown = parse(frontmatter);
      expect(doc, group.id).toEqual(group);
      expect(validate(doc), `${group.id}: ${JSON.stringify(validate.errors)}`).toBe(true);
      expect(source).toContain('[ASSUMPTION]');
    }
    expect(clients[0].scope).toBe('Sucursales');
    expect(clients[1].scope).toBe('Remodelación y mantenimiento');
    expect(clients[2].scope).toBeUndefined();
    expect(clients[3].scope).toBe('Remodelación y mantenimiento');
    expect(clients[4].scope).toBeUndefined();
  });

  it('filters permission and sorts numerically without mutating input or item order', () => {
    const permitted = [
      { ...clients[1], permission: true, order: 9 },
      { ...clients[0], permission: false, order: 1 },
      { ...clients[2], permission: true, order: 3 },
    ];
    const result = resolveClientGroups(permitted);
    expect(result.map(({ id }) => id)).toEqual([ids[2], ids[1]]);
    expect(result[1].items).toEqual(items[1]);
    expect(permitted.map(({ order }) => order)).toEqual([9, 1, 3]);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result[0])).toBe(true);
    expect(Object.isFrozen(result[0].items)).toBe(true);
    expect(
      resolveClientGroups([permitted[2], { ...permitted[0], order: 3 }]).map(({ id }) => id),
    ).toEqual([ids[2], ids[1]]);
  });

  it('rejects invalid runtime fields and identifies the group and field', () => {
    expect(() => resolveClientGroups([{ ...clients[0], name: ' ' }])).toThrow(
      /oficinas-gubernamentales.*name/i,
    );
    expect(() => resolveClientGroups([{ ...clients[0], scope: ' ' }])).toThrow(
      /oficinas-gubernamentales.*scope/i,
    );
    expect(() => resolveClientGroups([{ ...clients[0], items: [] }])).toThrow(
      /oficinas-gubernamentales.*items/i,
    );
    expect(() => resolveClientGroups([{ ...clients[0], order: 0 }])).toThrow(
      /oficinas-gubernamentales.*order/i,
    );
  });

  it('resolves project proof only from a known permitted group and validates all references', () => {
    const groups = clients.map((group, index) => ({ ...group, permission: index === 2 }));
    expect(resolveProjectClient(ids[2], groups)).toBe(names[2]);
    expect(resolveProjectClient(ids[1], groups)).toBeUndefined();
    expect(resolveProjectClient(undefined, groups)).toBeUndefined();
    expect(resolveProjectClient('missing', groups)).toBeUndefined();
    expect(() => validateClientGroupReferences(ids, groups)).not.toThrow();
    expect(() => validateClientGroupReferences(['missing'], groups)).toThrow(
      /missing.*clientGroupId/i,
    );
    expect(() => validateClientGroupReferences([ids[0]], [])).toThrow(
      /oficinas-gubernamentales.*clientGroupId/i,
    );
    expect(resolveProjectClient(ids[0])).toBeUndefined();
  });

  it('reports duplicate and invalid group ids, identifying the item and field', () => {
    expect(() => resolveClientGroups([clients[0], { ...clients[0], name: 'Otro nombre' }])).toThrow(
      /oficinas-gubernamentales.*id.*Otro nombre/i,
    );
    expect(() => resolveClientGroups([{ ...clients[0], id: 'bad id' as ClientGroupId }])).toThrow(
      /bad id.*id/i,
    );
  });

  it.each<[string, (group: Record<string, unknown>) => void, RegExp]>([
    ['missing id', (group) => delete group['id'], /id/],
    ['invalid id', (group) => (group['id'] = 'Not A Slug'), /id/],
    ['blank name', (group) => (group['name'] = ' '), /name/],
    ['missing name', (group) => delete group['name'], /name/],
    ['blank scope', (group) => (group['scope'] = ' '), /scope/],
    ['missing items', (group) => delete group['items'], /items/],
    ['empty items', (group) => (group['items'] = []), /items/],
    ['blank item', (group) => (group['items'] = [' ']), /items/],
    ['missing order', (group) => delete group['order'], /order/],
    ['negative order', (group) => (group['order'] = -1), /order/],
    ['fractional order', (group) => (group['order'] = 1.2), /order/],
    ['missing permission', (group) => delete group['permission'], /permission/],
    ['invalid permission', (group) => (group['permission'] = 'false'), /permission/],
    ['unexpected field', (group) => (group['extra'] = 'x'), /extra|additional/i],
  ])('rejects %s and names the field', (_name, change, field) => {
    const group = clone();
    change(group);
    expect(validate(group), `${group['id']}: ${JSON.stringify(validate.errors)}`).toBe(false);
    expect(JSON.stringify(validate.errors)).toMatch(field);
  });
});
