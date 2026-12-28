---
id: hero
overline: Explorando soluciones
headline: Instalaciones eléctricas para empresas, conforme a norma
lead: Ingeniería e instalación sin paros, multas de CFE ni inspecciones fallidas.
primaryCta: Cotiza tu proyecto
secondaryCta: Ver servicios
proofPoint: 3+ años · Cobertura en todo México
logo:
  src: media/logo/kva-logo-white-200.png
  src2x: media/logo/kva-logo-white-241.png
  width: 381
  height: 200
---

Hero copy for `#inicio`. Typed executable content: `src/app/core/content/hero.content.ts`,
validated by `src/app/core/schemas/hero.schema.json`. Read at runtime only through the
content facade.

- `headline` (at most 60 characters) is the page's only `<h1>`; `lead` is at most 120.
- `proofPoint` is required. Each `·`-separated segment must equal a recorded value in
  `facts` of `content/site.md` or a confirmed Trust item in `content/trust/`; an unrecorded
  segment fails validation. The proof stays visible when Confianza is hidden.
- `secondaryCta` ("Ver servicios") renders only while the Servicios section is visible.
- `logo` names the 200 px white-logo derivative (381×200) and its larger file; it shows at
  768 px and wider. The mobile first-screen logo is the header logo (Story 1.8).
