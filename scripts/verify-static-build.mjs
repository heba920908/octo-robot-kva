import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { create } from 'fontkit';
import { parse } from 'yaml';
import { serviceDocs, sourceFiles, readText, validationLeaks } from './content-checks.mjs';

const outputDir = 'dist/agency-portfolio';
const indexPath = join(outputDir, 'browser', 'index.html');
const failures = [];

failures.push(
  ...validationLeaks({
    sources: Object.fromEntries(
      sourceFiles('src')
        .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
        .map((file) => [file, readText(file)]),
    ),
    artifacts: existsSync(outputDir)
      ? Object.fromEntries(
          sourceFiles(outputDir)
            .filter((file) => /\.(?:js|json|map|html)$/.test(file))
            .map((file) => [file, readText(file)]),
        )
      : {},
  }),
);

function check(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

function editorialDocs(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const text = readFileSync(join(directory, name), 'utf8');
      return parse(/^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? '');
    });
}

check(existsSync(indexPath), `Missing prerendered page: ${indexPath}`);
check(!existsSync(join(outputDir, 'server')), 'Static output must not include a server bundle');

if (existsSync('package.json')) {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  check(!pkg.dependencies?.sharp, 'Sharp must remain development-only');
  check(pkg.devDependencies?.sharp === '0.35.5', 'Sharp encoder must stay pinned at 0.35.5');
  for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
    if (name !== 'images:build') {
      check(!/images:build|build-images/.test(command), `${name} must not generate images`);
    }
  }
}

for (const name of ['quicksand', 'outfit']) {
  const fontPath = join(outputDir, 'browser', 'media', 'fonts', `${name}-latin-wght.woff2`);
  try {
    const font = create(readFileSync(fontPath));
    check(
      font.glyphForCodePoint(0x00f1).path.commands.length > 0,
      `${name}: missing Spanish glyph`,
    );
    check(
      font.variationAxes.wght?.min === 300 && font.variationAxes.wght?.max === 600,
      `${name}: expected variable weights 300-600`,
    );
  } catch (error) {
    check(false, `Missing or invalid font ${fontPath}: ${error.message}`);
  }
}

if (existsSync(indexPath)) {
  const html = readFileSync(indexPath, 'utf8');
  const cspMatch = html.match(
    /<meta[^>]+http-equiv="Content-Security-Policy"[^>]+content="([^"]+)"/i,
  );
  const csp = cspMatch?.[1] ?? '';
  const requiredDirectives = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
  ];
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(
    ([, attributes, body]) =>
      !/\bsrc=/i.test(attributes) &&
      !/type="application\/(?:ld\+)?json"/i.test(attributes) &&
      body.trim().length > 0,
  );
  const externalResources = [
    ...html.matchAll(/<(?:script|link|img|source)\b[^>]*(?:src|href|srcset)="(https?:[^"]+)"/gi),
  ].map(([, url]) => url);

  check(/<html[^>]+lang="es-MX"/i.test(html), 'Document language must be es-MX');
  check(/<base href="\/octo-robot-kva\/">/i.test(html), 'Base href must be /octo-robot-kva/');
  check(/<title>kVA Instalaciones \|[^<]+<\/title>/i.test(html), 'Prerendered title is missing');
  check((html.match(/<h1\b/gi) ?? []).length === 1, 'Page must contain exactly one h1');
  check(html.includes('kVA Instalaciones'), 'Brand name must be prerendered');
  check(/<footer\b/i.test(html), 'Footer must be prerendered');
  const appBody = html.match(/<app-root\b[^>]*>([\s\S]*)/i)?.[1] ?? '';
  check(
    /^\s*(?:<app-skip-link\b[^>]*>\s*)?<a\b(?=[^>]*\bhref="#main")/i.test(appBody),
    'The skip link to #main must be the first focusable element',
  );
  const headerRegion = html.match(/<app-header\b[\s\S]*?<\/app-header>/i)?.[0] ?? '';
  check(headerRegion.length > 0, 'Sticky header must be prerendered');
  check(
    /<a\b(?=[^>]*\bhref="#inicio")(?=[^>]*\baria-label="kVA Instalaciones")[^>]*>/i.test(
      headerRegion,
    ),
    'Header logo link must target #inicio and be named "kVA Instalaciones"',
  );
  check(
    /<a\b(?=[^>]*\bhref="#contacto")(?=[^>]*\bclass="[^"]*header-cta)[^>]*>/i.test(headerRegion),
    'Header CTA must link to #contacto',
  );
  check(
    /<a\b(?=[^>]*\bhref="#servicios")(?=[^>]*\bclass="[^"]*header-link)[^>]*>/i.test(headerRegion),
    'Header must link to #servicios',
  );
  check(
    /<a\b(?=[^>]*\bhref="#proyectos")(?=[^>]*\bclass="[^"]*header-link)[^>]*>/i.test(headerRegion),
    'Header must link to #proyectos',
  );
  check(
    (headerRegion.match(/<nav\b/gi) ?? []).length === 1 &&
      /<nav\b(?=[^>]*\bid="menu-movil")(?=[^>]*\baria-label="Secciones")[^>]*>/i.test(headerRegion),
    'Header must prerender one nav#menu-movil named "Secciones"',
  );
  check(
    /<button\b(?=[^>]*\bid="menu-toggle")(?=[^>]*\bhidden\b)(?=[^>]*\baria-controls="menu-movil")(?=[^>]*\baria-expanded="false")(?=[^>]*\baria-label="Menú")[^>]*>/i.test(
      headerRegion,
    ),
    'Header must prerender the hidden menu button controlling #menu-movil',
  );
  check(
    /<main\b(?=[^>]*\bid="main")(?=[^>]*\btabindex="-1")[^>]*>/i.test(html),
    'main#main must be prerendered with tabindex="-1"',
  );
  const heroSection = html.match(/<section[^>]+id="inicio"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';
  check(heroSection.length > 0, 'Hero section #inicio must be prerendered');
  check((heroSection.match(/<h1\b/gi) ?? []).length === 1, 'Hero #inicio must contain the page h1');
  check(
    /<a[^>]+href="#contacto"/i.test(heroSection),
    'Hero primary CTA must link to #contacto in #inicio',
  );
  const servicesSection =
    html.match(/<section[^>]+id="servicios"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';
  check(servicesSection.length > 0, 'Services section #servicios must be prerendered');
  check(
    /<h2[^>]*id="servicios-title"[^>]*>Servicios integrales de instalaciones eléctricas<\/h2>/i.test(
      servicesSection,
    ),
    'Services section h2 title must be prerendered in #servicios',
  );
  check(
    (servicesSection.match(/<article\b/gi) ?? []).length >= 4,
    'Services section must prerender at least four service cards',
  );
  check(
    (servicesSection.match(/<article\b/gi) ?? []).length ===
      (
        servicesSection.match(
          /<a\b(?=[^>]*\bclass="[^"]*service-cta)(?=[^>]*\bhref="#contacto")[^>]*>/gi,
        ) ?? []
      ).length,
    'Every service card must prerender a CTA linking to #contacto',
  );
  const renderedItems = new Set(
    [...servicesSection.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((match) =>
      match[1]
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    ),
  );
  for (const service of existsSync('content/services') ? serviceDocs() : []) {
    for (const item of service.subServices) {
      check(
        renderedItems.has(item.replace(/\s+/g, ' ').trim()),
        `Sub-service "${item}" of ${service.id} must be prerendered in #servicios`,
      );
    }
  }
  check(
    !/<button\b|\bservice-toggle\b|\baria-expanded=|\baria-controls=/i.test(servicesSection),
    'Prerendered #servicios must not render a Sub-service disclosure toggle',
  );
  check(
    !/<(?:ul|li)\b[^>]*(?:\bhidden\b|\bstyle=)/i.test(servicesSection),
    'Prerendered #servicios must not hide any Sub-service list or item',
  );
  check(
    (html.match(/<a\b(?=[^>]*\bhref="#servicios")[^>]*>/gi) ?? []).length >= 2 &&
      /<a\b(?=[^>]*\bhref="#servicios")[^>]*>\s*Ver servicios\s*<\/a>/i.test(heroSection),
    'Header and Hero must link to the rendered #servicios section',
  );
  const projectsSection =
    html.match(/<section[^>]+id="proyectos"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';
  check(projectsSection.length > 0, 'Projects section #proyectos must be prerendered');
  check(
    /<h2[^>]*id="proyectos-title"[^>]*>Proyectos<\/h2>/i.test(projectsSection),
    'Projects section h2 title must be prerendered',
  );
  check(
    (projectsSection.match(/<article\b/gi) ?? []).length === 9 &&
      (projectsSection.match(/<h3\b/gi) ?? []).length === 9,
    'All nine Project titles must be prerendered in article headings',
  );
  check(
    !/<button\b|\baria-haspopup=|\bdata-project-id=/i.test(projectsSection),
    'Prerendered Projects must remain readable without buttons or detail hooks',
  );
  check(
    !/project-detail-title|kva-project(?:-detail)?-panel|project-carousel/i.test(html),
    'Prerendered HTML must not contain Project detail or carousel markup',
  );
  const nosotrosSection = html.match(/<app-nosotros\b[\s\S]*?<\/app-nosotros>/i)?.[0] ?? '';
  check(
    /<section[^>]+id="nosotros"/i.test(nosotrosSection),
    'Nosotros section #nosotros must be prerendered',
  );
  check(
    /<h2[^>]*id="nosotros-title"[^>]*>Nosotros<\/h2>/i.test(nosotrosSection) &&
      /<a\b(?=[^>]*\bhref="#nosotros")(?=[^>]*\bclass="[^"]*header-link)[^>]*>/i.test(headerRegion),
    'Nosotros title and header link must be prerendered',
  );
  check(
    (nosotrosSection.match(/<dt\b/gi) ?? []).length === 6 &&
      (nosotrosSection.match(/<dd\b/gi) ?? []).length === 6,
    'All six Nosotros values must be prerendered as a definition list',
  );
  const trustSection =
    html.match(
      /<section[^>]+id="confianza"[^>]*>[\s\S]*?(?=<app-contact\b|<section[^>]+id="contacto")/i,
    )?.[0] ?? '';
  check(trustSection.length > 0, 'Confianza section #confianza must be prerendered');
  check(
    /<h2[^>]*id="confianza-title"[^>]*>Confianza<\/h2>/i.test(trustSection) &&
      /<a\b(?=[^>]*\bhref="#confianza")(?=[^>]*\bclass="[^"]*header-link)[^>]*>/i.test(
        headerRegion,
      ),
    'Confianza title and header link must be prerendered',
  );
  const projectTitles = new Set(
    editorialDocs('content/projects').map((project) => project.title?.toLocaleLowerCase('es-MX')),
  );
  for (const group of editorialDocs('content/clients')) {
    if (group.permission !== false) continue;
    for (const value of [group.name, group.scope, ...(group.items ?? [])]) {
      if (typeof value !== 'string' || projectTitles.has(value.toLocaleLowerCase('es-MX')))
        continue;
      check(
        !html.toLocaleLowerCase('es-MX').includes(value.toLocaleLowerCase('es-MX')),
        `Unpermitted Client data must not appear in served HTML: ${group.id}`,
      );
    }
  }
  check(
    /<link\b(?=[^>]*\brel="preload")(?=[^>]*\bas="image")(?=[^>]*\bimagesrcset="[^"]*cover-blueprint-tools)(?=[^>]*\bfetchpriority="high")[^>]*>/i.test(
      html,
    ),
    'Hero image preload link is missing',
  );
  const contactSection =
    html.match(/<section[^>]+id="contacto"[^>]*>[\s\S]*?<\/section>/i)?.[0] ?? '';
  check(contactSection.length > 0, 'Contact section #contacto must be prerendered');
  check(
    /<h2[^>]*id="contacto-title"[^>]*>Contacto<\/h2>/i.test(contactSection),
    'Contact section h2 title must be prerendered in #contacto',
  );
  check(
    /<img[^>]+class="[^"]*contact-logo[^"]*"/i.test(contactSection),
    'Contact logo must be prerendered in #contacto',
  );
  check(
    /<h3[^>]*>Ing\. Alfredo Hernández<\/h3>/i.test(contactSection),
    'Contact name h3 must be prerendered in #contacto',
  );
  check(
    /<button[^>]+class="[^"]*copy-button[^"]*"[^>]+hidden/i.test(contactSection) ||
      /<button[^>]+hidden[^>]+class="[^"]*copy-button[^"]*"/i.test(contactSection),
    'Copy button in #contacto must be hidden in prerendered static HTML',
  );
  check(
    /<a[^>]+class="[^"]*contact-cta[^"]*"[^>]+href="mailto:proyectos1@kvainstalaciones\.mx\?subject=%5Bkvainstalaciones\.mx%5D%20Contacto"/i.test(
      contactSection,
    ) ||
      /<a[^>]+href="mailto:proyectos1@kvainstalaciones\.mx\?subject=%5Bkvainstalaciones\.mx%5D%20Contacto"[^>]+class="[^"]*contact-cta[^"]*"/i.test(
        contactSection,
      ),
    'Contact CTA link must be prerendered in #contacto',
  );
  check(
    !/aria-haspopup=/i.test(html),
    'Prerendered dialog triggers must not carry aria-haspopup (it is added after hydration)',
  );
  check(
    !/data-contact-cta|id="(?:header|hero|contact)-cta"|id="service-cta-|id="composer-|composerTitle|contact-composer|kva-composer-panel|mat-mdc-dialog|cdk-overlay-container/i.test(
      html,
    ),
    'Prerendered HTML must not contain Contact composer markup or contact-CTA hooks',
  );
  check(
    !/<a\b(?=[^>]*\sclass="(?:[^"]*\s)?service-cta(?:\s[^"]*)?")(?=[^>]*\sdata-service-id\s*=)[^>]*>/i.test(
      html,
    ),
    'Prerendered Service CTA anchors must not carry data-service-id (it is added after hydration)',
  );
  check(/<section[^>]+id="aviso"/i.test(html), 'Privacy notice section #aviso must be prerendered');
  check(/<a[^>]+href="#aviso"/i.test(html), 'Footer must link to #aviso');
  check(
    !/data-privacy-cta|footer-privacy-link|composer-privacy-link|id="privacy-(?:title|body)"|privacy-dialog|kva-privacy-panel/i.test(
      html,
    ),
    'Prerendered HTML must not contain Privacy dialog markup or privacy-CTA hooks',
  );
  check(
    /<a[^>]+href="mailto:proyectos1@kvainstalaciones\.mx\?subject=%5Bkvainstalaciones\.mx%5D%20Contacto"/i.test(
      html,
    ),
    'Tagged direct mailto link must be prerendered',
  );
  check(/<a[^>]+href="tel:\+525640003344"/i.test(html), 'Phone link must be prerendered');
  check(!/proyectos2@|4029/i.test(html), 'Second contact channel must not be published');
  check(/<link[^>]+rel="icon"[^>]+href="media\/kva-icon\.png"/i.test(html), 'kVA icon is missing');
  check(existsSync(join(outputDir, 'browser', 'media', 'kva-icon.png')), 'Icon file is missing');
  check(
    /<app-root\b[^>]*\bng-server-context="ssg"/i.test(html),
    'App root must be prerendered for hydration',
  );
  check(
    /<script id="ng-state" type="application\/json">/i.test(html),
    'Hydration state block is missing',
  );
  requiredDirectives.forEach((directive) =>
    check(csp.includes(directive), `CSP is missing: ${directive}`),
  );
  check(inlineScripts.length === 0, 'Executable inline scripts are not allowed');
  check(
    externalResources.length === 0,
    `External resources found: ${externalResources.join(', ')}`,
  );
}

if (failures.length > 0) {
  console.error(`Static build verification failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

console.log('Static build verification passed.');
