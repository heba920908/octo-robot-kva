import { projectCardInvokerId, projectDetail } from './project-detail.behavior';

describe('project-detail behavior (4.3-AC-01, AC-02, AC-04)', () => {
  const id = 'red-ambiental';
  const invokerId = projectCardInvokerId(id);
  const closed = { kind: 'closed' } as const;
  const opened = { kind: 'open', projectId: id, invokerId } as const;
  const open = { type: 'open', projectId: id, invokerId } as const;
  const openEffect = {
    kind: 'layer',
    action: 'open',
    overlay: 'project-detail',
    input: { projectId: id },
  } as const;
  const closeEffect = { kind: 'layer', action: 'close', overlay: 'project-detail' } as const;
  const focusEffect = { kind: 'focus', target: invokerId } as const;

  it('opens with typed input and never opens twice', () => {
    expect(projectDetail.transition(closed, open)).toEqual({
      state: opened,
      effects: [openEffect],
    });
    expect(projectDetail.transition(opened, open)).toBeNull();
  });

  it.each(['close-button', 'escape', 'scrim'] as const)(
    'closes on %s before restoring focus',
    (type) => {
      expect(projectDetail.transition(opened, { type })).toEqual({
        state: closed,
        effects: [closeEffect, focusEffect],
      });
      expect(projectDetail.transition(closed, { type })).toBeNull();
    },
  );

  it('focuses on Back without consuming an already consumed history entry', () => {
    expect(projectDetail.transition(opened, { type: 'back' })).toEqual({
      state: closed,
      effects: [focusEffect],
    });
    expect(projectDetail.transition(closed, { type: 'back' })).toBeNull();
  });

  it('rejects invalid project IDs and mismatched invokers', () => {
    for (const projectId of ['', 'Red Ambiental', 'red_ambiental', '../red']) {
      expect(projectDetail.transition(closed, { ...open, projectId })).toBeNull();
    }
    expect(projectDetail.transition(closed, { ...open, invokerId: 'other' })).toBeNull();
    expect(
      projectDetail.transition({ ...opened, invokerId: 'other' }, { type: 'back' }),
    ).toBeNull();
  });
});
