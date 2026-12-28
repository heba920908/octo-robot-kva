import { hero } from './hero.content';
import { validateHeroProof } from './hero-proof';
import { siteContent } from './site.content';
import { trustItems, type TrustItem } from './trust.content';

const facts = siteContent.facts;
const fixture = (id: string, claim: string, confirmed = true): TrustItem => ({
  id,
  claim,
  kind: 'general',
  confirmed,
});

describe('Hero proof (5.2-AC-03)', () => {
  it('accepts exact launch claims and typed facts independently of Trust visibility', () => {
    expect(validateHeroProof(hero.proofPoint, trustItems, facts)).toEqual([
      '3+ años',
      'Cobertura en todo México',
    ]);
    expect(validateHeroProof(hero.proofPoint, [], facts)).toEqual([
      '3+ años',
      'Cobertura en todo México',
    ]);
    expect(validateHeroProof(hero.proofPoint, [trustItems[2]], facts)).toEqual([
      '3+ años',
      'Cobertura en todo México',
    ]);
    expect(validateHeroProof('3+ años', [trustItems[0]], {})).toEqual(['3+ años']);
  });

  it('accepts confirmed fixture claims and supplied typed facts exactly', () => {
    expect(
      validateHeroProof(
        'Hecho confirmado · Dato del sitio',
        [fixture('fixture', 'Hecho confirmado')],
        {
          fixture: 'Dato del sitio',
        },
      ),
    ).toEqual(['Hecho confirmado', 'Dato del sitio']);
    expect(
      validateHeroProof(
        'Hecho confirmado · Dato del sitio',
        [fixture('fixture', ' Hecho confirmado ')],
        {
          fixture: ' Dato del sitio ',
        },
      ),
    ).toEqual(['Hecho confirmado', 'Dato del sitio']);
    expect(validateHeroProof('Dato · exacto', [fixture('fixture', 'Dato · exacto')], {})).toEqual([
      'Dato · exacto',
    ]);
  });

  it.each([
    ['unknown', 'Cobertura internacional', /unsupported segment.*Cobertura internacional/],
    ['unconfirmed only', 'NOM-001-SEDE-2012', /unsupported segment.*NOM-001-SEDE-2012/],
    ['empty', '', /empty segment/],
    ['blank', '  ', /empty segment/],
    ['leading empty', '· 3+ años', /empty segment/],
    ['middle empty', '3+ años · · Cobertura en todo México', /empty segment/],
    ['trailing empty', '3+ años · ', /empty segment/],
    ['unsupported after known', '3+ años · 10 años', /unsupported segment.*10 años/],
    ['partial match', '3+', /unsupported segment.*3\+/],
    ['case mismatch', 'cobertura en todo méxico', /unsupported segment/],
  ])('rejects %s', (_name, proofPoint, error) => {
    expect(() => validateHeroProof(proofPoint, trustItems, facts)).toThrow(error);
  });

  it('rejects an unconfirmed fixture even when it matches another item or a blank fact', () => {
    expect(() =>
      validateHeroProof('Solo sin confirmar', [fixture('fixture', 'Solo sin confirmar', false)], {
        blank: ' ',
      }),
    ).toThrow(/unsupported segment.*Solo sin confirmar/);
    expect(() => validateHeroProof('Otro', [], { blank: ' ' })).toThrow(/unsupported segment/);
  });
});
