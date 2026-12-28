import Ajv2020 from 'ajv/dist/2020';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import projectSchema from '../schemas/project.schema.json';
import { images } from './images.content';
import { projects, resolveProjects, type ProjectContent } from './projects.content';
import { services } from './services.content';

const validate = new Ajv2020({ allErrors: true, strict: true }).compile(projectSchema);
const serviceIds = services.map((service) => service.id);

function clone(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(projects[0])) as Record<string, unknown>;
}

describe('projects content (4.1-AC-01)', () => {
  it('validates nine brochure Projects with 20 unique photos and exact editorial parity', () => {
    expect(projects).toHaveLength(9);
    expect(projects.map((project) => project.photos.length)).toEqual([2, 2, 4, 2, 1, 2, 5, 1, 1]);
    expect(new Set(projects.map((project) => project.id)).size).toBe(9);
    const photos = projects.flatMap((project) => project.photos);
    expect(photos).toHaveLength(20);
    expect(new Set(photos.map((item) => item.id)).size).toBe(20);
    expect(readdirSync('content/projects').sort()).toEqual(
      projects.map((project) => `${project.id}.md`).sort(),
    );
    for (const project of projects) {
      expect(validate(project), `${project.id}: ${JSON.stringify(validate.errors)}`).toBe(true);
      const editorial = readFileSync(`content/projects/${project.id}.md`, 'utf8');
      const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(editorial)?.[1] ?? '';
      expect(parse(frontmatter), project.id).toEqual(project);
      expect(editorial).toContain('Service mapping');
      expect(serviceIds).toContain(project.serviceId);
      for (const item of project.photos) {
        expect(item.alt.length).toBeLessThanOrEqual(125);
        expect(item.alt).not.toBe(project.title);
        expect(item.alt).toBe(images[item.id as keyof typeof images].alt);
        expect(item.source).toBe('Brochure kVA 2025');
        expect(item.license).toBe('supplied by kVA');
      }
    }
  });

  it('resolves 7 Instalaciones and 2 Puesta en marcha Projects to existing images', () => {
    expect(projects.filter((project) => project.serviceId === 'instalaciones')).toHaveLength(7);
    expect(
      projects.filter((project) => project.serviceId === 'puesta-en-marcha-y-validaciones'),
    ).toHaveLength(2);
    const resolved = resolveProjects(projects, serviceIds, images);
    expect(resolved).toHaveLength(9);
    for (const project of resolved) {
      expect(project.photos[0].base).toContain('media/projects/');
      expect(project.photos[0].width).toBeGreaterThan(0);
      expect(project.photos[0].alt).toBe(
        projects.find((item) => item.id === project.id)?.photos[0].alt,
      );
    }
  });

  it('rejects duplicates and unknown Services naming the affected Project', () => {
    expect(() => resolveProjects([projects[0], projects[0]], serviceIds, images)).toThrow(
      /red-ambiental.*duplicate/,
    );
    expect(() =>
      resolveProjects([{ ...projects[0], serviceId: 'missing' }], serviceIds, images),
    ).toThrow(/red-ambiental.*serviceId/);
  });

  it('unpublishes Projects without remaining photos and preserves order for others', () => {
    const docs = [
      projects[0],
      { ...projects[1], photos: [{ ...projects[1].photos[0], id: 'missing' }] },
    ];
    expect(resolveProjects(docs, serviceIds, images).map((project) => project.id)).toEqual([
      'red-ambiental',
    ]);
    expect(
      resolveProjects(
        [
          {
            ...projects[0],
            photos: [projects[0].photos[0], { ...projects[0].photos[1], id: 'missing' }],
          },
        ],
        serviceIds,
        images,
      )[0].photos,
    ).toHaveLength(1);
    expect(resolveProjects([], serviceIds, images)).toEqual([]);
  });

  it('accepts optional editorial fields and fixture placeholders without adding launch claims', () => {
    const fixture: ProjectContent = {
      ...projects[0],
      placeholder: true,
      summary: 'Resumen',
      scope: 'Alcance',
      outcome: 'Resultado',
      location: 'México',
      year: 2025,
      standards: ['NOM-001-SEDE-2012'],
      client: 'clientes-varios',
      clientGroupId: 'clientes-varios',
    };
    expect(validate(fixture), JSON.stringify(validate.errors)).toBe(true);
    expect(
      projects.every(
        (project) => project.placeholder === false && !project.summary && !project.client,
      ),
    ).toBe(true);
  });

  it.each<[string, (doc: Record<string, unknown>) => void, RegExp]>([
    ['id', (doc) => delete doc['id'], /id/],
    ['title', (doc) => (doc['title'] = ' '), /title/],
    ['serviceId', (doc) => (doc['serviceId'] = 'bad id'), /serviceId/],
    ['placeholder', (doc) => delete doc['placeholder'], /placeholder/],
    ['photos', (doc) => (doc['photos'] = []), /photos/],
    ['alt', (doc) => delete (doc['photos'] as Record<string, unknown>[])[0]['alt'], /alt/],
    ['source', (doc) => delete (doc['photos'] as Record<string, unknown>[])[0]['source'], /source/],
    [
      'license',
      (doc) => delete (doc['photos'] as Record<string, unknown>[])[0]['license'],
      /license/,
    ],
    [
      'long alt',
      (doc) => ((doc['photos'] as Record<string, unknown>[])[0]['alt'] = 'a'.repeat(126)),
      /alt/,
    ],
    [
      'wrong source',
      (doc) => ((doc['photos'] as Record<string, unknown>[])[0]['source'] = 'external'),
      /source/,
    ],
    [
      'wrong license',
      (doc) => ((doc['photos'] as Record<string, unknown>[])[0]['license'] = 'external'),
      /license/,
    ],
    ['empty summary', (doc) => (doc['summary'] = ' '), /summary/],
    ['invalid client', (doc) => (doc['client'] = 'bad client'), /client/],
    ['invalid clientGroupId', (doc) => (doc['clientGroupId'] = 'bad id'), /clientGroupId/],
  ])('names Project and invalid field: %s', (_name, change, field) => {
    const doc = clone();
    change(doc);
    expect(validate(doc)).toBe(false);
    expect(`${doc['id']}: ${JSON.stringify(validate.errors)}`).toMatch(field);
  });
});
