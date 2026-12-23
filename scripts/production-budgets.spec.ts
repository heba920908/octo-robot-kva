import { readFileSync } from 'node:fs';

describe('production budget thresholds', () => {
  it('warns before the PRD error limits without accepting new initial or style growth silently', () => {
    const workspace = JSON.parse(readFileSync('angular.json', 'utf8'));
    const budgets = workspace.projects['agency-portfolio'].architect.build.configurations.production
      .budgets as { type: string; maximumWarning: string; maximumError: string }[];

    for (const [type, maximumWarning, maximumError] of [
      ['initial', '600kB', '1MB'],
      ['anyComponentStyle', '6kB', '8kB'],
    ]) {
      expect(budgets.filter((budget) => budget.type === type)).toEqual([
        { type, maximumWarning, maximumError },
      ]);
    }
  });
});
