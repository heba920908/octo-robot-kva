export interface ClientGroup {
  readonly id: string;
  readonly name: string;
  readonly scope?: string;
  readonly items: readonly string[];
  readonly order: number;
  readonly permission: boolean;
}

const clientGroupSeed = [
  {
    id: 'oficinas-gubernamentales',
    name: 'Oficinas Gubernamentales',
    scope: 'Sucursales',
    items: ['Guadalajara', 'Morelia', 'Culiacán', 'Cd. Obregón', 'Toluca'],
    order: 1,
    permission: false,
  },
  {
    id: 'grupo-accionario-attie',
    name: 'Grupo Accionario Attie',
    scope: 'Remodelación y mantenimiento',
    items: [
      'Corporativo',
      'Predio La Naranja',
      'Predio Calle 3',
      'Predio Naucalpan',
      'Radiatas',
      'Cidros',
      'Doña Rosa',
      'CBS',
    ],
    order: 2,
    permission: false,
  },
  {
    id: 'clientes-varios',
    name: 'Clientes Varios',
    items: ['Site farmacéutica', 'Call center', 'Tiendas comerciales', 'Sucursales bancarias'],
    order: 3,
    permission: false,
  },
  {
    id: 'inmobiliaria-goytia',
    name: 'Inmobiliaria Goytia',
    scope: 'Remodelación y mantenimiento',
    items: [
      'Corporativo',
      'Torre Axis',
      'Sucursal Satélite',
      'Museos',
      'Colegios',
      'Departamentos',
    ],
    order: 4,
    permission: false,
  },
  {
    id: 'chr-construcciones',
    name: 'CHR Construcciones',
    items: [
      'Red Ambiental',
      'Keyence',
      'The Pool',
      'Sulzer',
      'NSC Asesores',
      'YUME',
      'KIA',
      'Elanco',
    ],
    order: 5,
    permission: false,
  },
] as const satisfies readonly ClientGroup[];

export type ClientGroupId = (typeof clientGroupSeed)[number]['id'];

export const clientGroups: readonly ClientGroup[] = Object.freeze(
  clientGroupSeed.map((group) =>
    Object.freeze({ ...group, items: Object.freeze([...group.items]) }),
  ),
);

/** Raw editorial content; only permitted groups may be consumed for publication. */
export const clients = clientGroups;

function indexedGroups(docs: readonly ClientGroup[]): ReadonlyMap<string, ClientGroup> {
  const groups = new Map<string, ClientGroup>();
  for (const group of docs) {
    const invalid = (field: string): never => {
      throw new Error(`Client group ${group.id}: invalid ${field}`);
    };
    if (typeof group.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group.id)) {
      throw new Error(`Client group ${group.name} (${group.id}): invalid id`);
    }
    if (groups.has(group.id)) {
      throw new Error(
        `Client group ${group.id}: duplicate id (${groups.get(group.id)?.name} / ${group.name})`,
      );
    }
    if (typeof group.name !== 'string' || !group.name.trim()) invalid('name');
    if (group.scope !== undefined && (typeof group.scope !== 'string' || !group.scope.trim())) {
      invalid('scope');
    }
    if (
      !Array.isArray(group.items) ||
      !group.items.length ||
      group.items.some((item) => typeof item !== 'string' || !item.trim())
    ) {
      invalid('items');
    }
    if (!Number.isInteger(group.order) || group.order < 1) invalid('order');
    if (typeof group.permission !== 'boolean') invalid('permission');
    groups.set(group.id, group);
  }
  return groups;
}

export function resolveClientGroups(docs: readonly ClientGroup[]): readonly ClientGroup[] {
  indexedGroups(docs);
  return Object.freeze(
    docs
      .filter((group) => group.permission === true)
      .map((group) => Object.freeze({ ...group, items: Object.freeze([...group.items]) }))
      .sort((a, b) => a.order - b.order),
  );
}

export const permittedClients = resolveClientGroups(clientGroups);

export function resolveProjectClient(
  clientGroupId: string | undefined,
  docs: readonly ClientGroup[] = clientGroups,
): string | undefined {
  if (!clientGroupId) return undefined;
  const group = indexedGroups(docs).get(clientGroupId);
  return group?.permission === true ? group.name : undefined;
}

export function validateClientGroupReferences(
  references: readonly string[],
  docs: readonly ClientGroup[] = clientGroups,
): void {
  const groups = indexedGroups(docs);
  for (const id of references) {
    if (!groups.has(id)) throw new Error(`Client group ${id}: unknown clientGroupId`);
  }
}
