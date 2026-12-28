import { resolveTrustItems, type TrustItem } from './trust-items';

export interface HeroProofFacts {
  readonly [key: string]: string;
}

export function validateHeroProof(
  proofPoint: string,
  items: readonly TrustItem[],
  facts: HeroProofFacts,
): readonly string[] {
  if (typeof proofPoint !== 'string' || !/\S/.test(proofPoint))
    throw new Error('Hero proofPoint: empty segment');
  const known = new Set([
    ...resolveTrustItems(items).map((item) => item.claim.trim()),
    ...Object.values(facts)
      .filter((fact) => typeof fact === 'string' && /\S/.test(fact))
      .map((fact) => fact.trim()),
  ]);
  if (known.has(proofPoint.trim())) return [proofPoint.trim()];
  return proofPoint.split('·').map((part) => {
    const segment = part.trim();
    if (!segment) throw new Error('Hero proofPoint: empty segment');
    if (!known.has(segment)) throw new Error(`Hero proofPoint: unsupported segment "${segment}"`);
    return segment;
  });
}

export const validateHeroProofPoint = validateHeroProof;
