import type { ResponsiveImageMetadata } from './images.content';

export interface ProjectPhoto {
  readonly id: string;
  readonly alt: string;
  readonly source: string;
  readonly license: string;
}

export interface ProjectContent {
  readonly id: string;
  readonly title: string;
  readonly serviceId: string;
  readonly placeholder: boolean;
  readonly photos: readonly ProjectPhoto[];
  readonly summary?: string;
  readonly scope?: string;
  readonly outcome?: string;
  readonly location?: string;
  readonly year?: number;
  readonly standards?: readonly string[];
  readonly client?: string;
  readonly clientGroupId?: string;
}

function photo(id: string, alt: string): ProjectPhoto {
  return { id, alt, source: 'Brochure kVA 2025', license: 'supplied by kVA' };
}

// Editorial source: content/projects/<slug>.md (one document per brochure Project).
export const projects: readonly ProjectContent[] = [
  {
    id: 'red-ambiental',
    title: 'Red Ambiental',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo('red-ambiental-01', 'Área de convivencia con barra, bancos y luminarias colgantes.'),
      photo(
        'red-ambiental-02',
        'Oficina abierta con estaciones de trabajo y tuberías visibles en el techo.',
      ),
    ],
  },
  {
    id: 'larousse',
    title: 'Larousse',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo('larousse-01', 'Sala de juntas con mesas, sillas y plafón de paneles de colores.'),
      photo('larousse-02', 'Área interior con sillones blancos y una pantalla en el muro.'),
    ],
  },
  {
    id: 'canalizacion-cableado-industrial-comercial',
    title: 'Canalización y Cableado (Industrial y Comercial)',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo(
        'canalizacion-cableado-industrial-comercial-01',
        'Tres conductores con terminales conectados a equipos eléctricos.',
      ),
      photo(
        'canalizacion-cableado-industrial-comercial-02',
        'Tuberías y cables de colores ordenados en una instalación suspendida.',
      ),
      photo(
        'canalizacion-cableado-industrial-comercial-03',
        'Fila de gabinetes eléctricos grises en un cuarto de equipos.',
      ),
      photo(
        'canalizacion-cableado-industrial-comercial-04',
        'Gabinetes eléctricos y canalizaciones instalados sobre un muro blanco.',
      ),
    ],
  },
  {
    id: 'site-paralelo-redundante-farmaceutica',
    title: 'Site en Sistema Paralelo Redundante, Industria Farmacéutica',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo(
        'site-paralelo-redundante-farmaceutica-01',
        'Tres gabinetes grises con canalizaciones verticales sobre un muro.',
      ),
      photo(
        'site-paralelo-redundante-farmaceutica-02',
        'Cuarto con equipos eléctricos, gabinetes y luminarias de techo.',
      ),
    ],
  },
  {
    id: 'maniobras-equipos-electricos',
    title: 'Maniobras de Equipos Eléctricos',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo(
        'maniobras-equipos-electricos-01',
        'Secuencia de maniobras con grúa y un equipo eléctrico de gran tamaño.',
      ),
    ],
  },
  {
    id: 'acometidas-media-baja-tension',
    title: 'Acometidas en Media y Baja Tensión',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo(
        'acometidas-media-baja-tension-01',
        'Conductores rojos y negros conectados en un tablero eléctrico abierto.',
      ),
      photo(
        'acometidas-media-baja-tension-02',
        'Gabinete eléctrico abierto con interruptores y mandos de operación.',
      ),
    ],
  },
  {
    id: 'canalizacion-cableado-alimentadores',
    title: 'Canalización y Cableado de Alimentadores',
    serviceId: 'instalaciones',
    placeholder: false,
    photos: [
      photo(
        'canalizacion-cableado-alimentadores-01',
        'Charolas portacables instaladas a lo largo de un muro interior.',
      ),
      photo(
        'canalizacion-cableado-alimentadores-02',
        'Charolas metálicas sobre equipos y gabinetes eléctricos.',
      ),
      photo(
        'canalizacion-cableado-alimentadores-03',
        'Técnico con casco bajo una red de charolas metálicas suspendidas.',
      ),
      photo(
        'canalizacion-cableado-alimentadores-04',
        'Cables negros sujetos y conectados a barras dentro de un tablero.',
      ),
      photo(
        'canalizacion-cableado-alimentadores-05',
        'Conductores negros agrupados a la entrada de un gabinete eléctrico.',
      ),
    ],
  },
  {
    id: 'sistema-tierras-pararrayos',
    title: 'Sistema de Tierras y Pararrayos',
    serviceId: 'puesta-en-marcha-y-validaciones',
    placeholder: false,
    photos: [
      photo(
        'sistema-tierras-pararrayos-01',
        'Carrete de conductor y conexiones dentro de un registro circular en el suelo.',
      ),
    ],
  },
  {
    id: 'mantenimiento-equipos',
    title: 'Mantenimiento a Equipos',
    serviceId: 'puesta-en-marcha-y-validaciones',
    placeholder: false,
    photos: [
      photo(
        'mantenimiento-equipos-01',
        'Transformador y fotografías de revisión de conexiones y componentes eléctricos.',
      ),
    ],
  },
];

export interface ResolvedProjectPhoto extends ProjectPhoto, ResponsiveImageMetadata {}

export interface ResolvedProject extends Omit<ProjectContent, 'photos'> {
  readonly photos: readonly ResolvedProjectPhoto[];
}

export function resolveProjects(
  docs: readonly ProjectContent[],
  serviceIds: readonly string[],
  imageMetadata: Readonly<Record<string, ResponsiveImageMetadata>>,
): readonly ResolvedProject[] {
  const ids = new Set<string>();
  const knownServices = new Set(serviceIds);
  const resolved: ResolvedProject[] = [];
  for (const project of docs) {
    if (ids.has(project.id))
      throw new Error(`Project ${project.id}: duplicate id (${project.title})`);
    ids.add(project.id);
    if (!knownServices.has(project.serviceId)) {
      throw new Error(`Project ${project.id}: unknown serviceId ${project.serviceId}`);
    }
    const photos = project.photos
      .filter((item) => Object.hasOwn(imageMetadata, item.id))
      .map((item) => ({ ...imageMetadata[item.id], ...item }));
    if (photos.length) resolved.push({ ...project, photos });
  }
  return resolved;
}
