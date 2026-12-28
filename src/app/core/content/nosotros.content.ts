export interface NosotrosValue {
  readonly name: string;
  readonly description: string;
}

export interface NosotrosContent {
  readonly id: 'nosotros';
  readonly philosophyHeading: string;
  readonly philosophy: string;
  readonly essenceHeading: string;
  readonly missionHeading: string;
  readonly mission: string;
  readonly visionHeading: string;
  readonly vision: string;
  readonly valuesHeading: string;
  readonly values: readonly NosotrosValue[];
}

// Editorial source: content/nosotros.md.
export const nosotros: NosotrosContent = {
  id: 'nosotros',
  philosophyHeading: 'Nuestra filosofía',
  philosophy:
    'En kVA creemos que la calidad y la seguridad son fundamentales en cada proyecto eléctrico. Buscamos mejorar nuestra forma de trabajar con integridad, innovación y colaboración, y construir relaciones duraderas con nuestros clientes y colaboradores.',
  essenceHeading: 'Esencia corporativa',
  missionHeading: 'Misión',
  mission:
    'En kVA nos comprometemos a ofrecer soluciones eléctricas seguras, eficientes e innovadoras. Brindamos servicios de instalación respaldados por la experiencia de nuestro equipo y nuestro compromiso con la calidad y la excelencia.',
  visionHeading: 'Visión',
  vision:
    'Buscamos que nuestras instalaciones eléctricas se distingan por su calidad, seguridad y sostenibilidad. En kVA visualizamos un futuro donde nuestras soluciones contribuyen a comunidades más seguras, eficientes y conectadas.',
  valuesHeading: 'Nuestros valores',
  values: [
    {
      name: 'Excelencia',
      description:
        'Buscamos la calidad y la eficiencia en cada proyecto y en nuestras instalaciones.',
    },
    {
      name: 'Seguridad',
      description: 'Es nuestra prioridad; trabajamos para crear entornos de trabajo seguros.',
    },
    {
      name: 'Integridad',
      description:
        'Actuamos con honestidad, ética y transparencia en cada proyecto y relación comercial.',
    },
    {
      name: 'Compromiso',
      description: 'Escuchamos las necesidades de nuestros clientes y colaboramos para atenderlas.',
    },
    {
      name: 'Colaboración',
      description: 'Fomentamos un ambiente colaborativo y aportamos al éxito colectivo.',
    },
    {
      name: 'Adaptabilidad',
      description: 'Ajustamos nuestras soluciones a las necesidades específicas de cada proyecto.',
    },
  ],
};

const unsupported =
  /\b(?:(?:los|las)\s+mejores|(?:el|la)\s+mejor|l[ií]der(?:es)?|(?:los|las|el|la)\s+m[aá]s\s+alt(?:os|as|o|a)s?\s+est[aá]ndar(?:es)?|superar(?:\s+(?:las|sus))?\s+expectativas)\b/i;
const brand = /\bkva\b/gi;

export function resolveNosotros(
  data: NosotrosContent | null | undefined = nosotros,
): NosotrosContent | null {
  if (data === null) return null;
  if (data.id !== 'nosotros') throw new Error('nosotros: id: expected nosotros');
  if (!Array.isArray(data.values) || data.values.length === 0) {
    throw new Error('nosotros: values: expected at least one value');
  }
  const names = new Set<string>();
  const texts: readonly [string, string][] = [
    ['philosophyHeading', data.philosophyHeading],
    ['philosophy', data.philosophy],
    ['essenceHeading', data.essenceHeading],
    ['missionHeading', data.missionHeading],
    ['mission', data.mission],
    ['visionHeading', data.visionHeading],
    ['vision', data.vision],
    ['valuesHeading', data.valuesHeading],
    ...data.values.flatMap((value, index): [string, string][] => [
      [`values.${index}.name`, value?.name],
      [`values.${index}.description`, value?.description],
    ]),
  ];
  for (const [field, text] of texts) {
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error(`nosotros: ${field}: expected non-empty text`);
    }
    if (unsupported.test(text) || [...text.matchAll(brand)].some(([token]) => token !== 'kVA')) {
      throw new Error(`nosotros: ${field}: unsupported published copy`);
    }
  }
  data.values.forEach(({ name }, index) => {
    const key = name.trim().normalize('NFC').toLocaleLowerCase('es-MX');
    if (names.has(key)) throw new Error(`nosotros: values.${index}.name: duplicate value ${name}`);
    names.add(key);
  });
  return data;
}
