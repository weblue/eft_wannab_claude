import { describe, it, expect } from 'vitest';

/**
 * Extracted "Next 5 Hand-Overs" logic from HomePage.
 * Returns the first 5 quests from quest_orders.front that are not yet completed.
 */
function getNextQuests(
  frontOrder: string[],
  completedQuests: string[],
  limit = 5
): string[] {
  return frontOrder
    .filter((qid) => !completedQuests.includes(qid))
    .slice(0, limit);
}

const FRONT_ORDER = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'];

describe('next 5 hand-overs logic', () => {
  it('returns first 5 uncompleted quests from front order', () => {
    const result = getNextQuests(FRONT_ORDER, []);
    expect(result).toEqual(['q1', 'q2', 'q3', 'q4', 'q5']);
  });

  it('skips quests already in completed_quests', () => {
    const result = getNextQuests(FRONT_ORDER, ['q1', 'q3']);
    expect(result).not.toContain('q1');
    expect(result).not.toContain('q3');
    expect(result).toContain('q2');
    expect(result).toContain('q4');
    expect(result).toContain('q5');
  });

  it('returns fewer than 5 if not enough quests remain', () => {
    const result = getNextQuests(FRONT_ORDER, ['q1', 'q2', 'q3', 'q4', 'q5']);
    expect(result).toEqual(['q6', 'q7']);
    expect(result.length).toBe(2);
  });

  it('returns empty array when all quests are completed', () => {
    const result = getNextQuests(FRONT_ORDER, FRONT_ORDER);
    expect(result).toEqual([]);
  });

  it('returns empty array when front order is empty', () => {
    const result = getNextQuests([], ['q1', 'q2']);
    expect(result).toEqual([]);
  });

  it('preserves the original order from front order list', () => {
    const result = getNextQuests(FRONT_ORDER, ['q2']);
    expect(result[0]).toBe('q1');
    expect(result[1]).toBe('q3');
  });
});
