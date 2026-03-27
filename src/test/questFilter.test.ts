import { describe, it, expect } from 'vitest';
import type { QuestInfo, ItemInfo, QuestsData } from '../types';

type ItemsData = Record<string, ItemInfo>;

/**
 * Extracted search filter logic from QuestsPage.matchesSearch.
 * Returns true when the quest has a cost item whose name contains the search string.
 */
function matchesSearch(
  search: string,
  questId: string,
  traderKey: string,
  quests: QuestsData,
  items: ItemsData
): boolean {
  if (!search) return true;
  const quest: QuestInfo | undefined = quests[traderKey]?.[questId];
  if (!quest) return false;
  return quest.cost.some((c) =>
    items[c.id]?.name.toLowerCase().includes(search.toLowerCase())
  );
}

const mockItems: ItemsData = {
  'item-shampoo': { name: 'Shampoo', img: 'shampoo.png' },
  'item-soap': { name: 'Soap', img: 'soap.png' },
  'item-bandage': { name: 'Bandage', img: 'bandage.png' },
};

const mockQuests: QuestsData = {
  therapist: {
    'quest-hygiene': {
      name: 'Hygiene',
      cost: [
        { id: 'item-shampoo', count: 3 },
        { id: 'item-soap', count: 2 },
      ],
    },
    'quest-medical': {
      name: 'Medical',
      cost: [{ id: 'item-bandage', count: 5 }],
    },
    'quest-empty': {
      name: 'Empty Quest',
      cost: [],
    },
  },
};

describe('quest search filter', () => {
  it('returns true when search is empty (no filter)', () => {
    expect(matchesSearch('', 'quest-hygiene', 'therapist', mockQuests, mockItems)).toBe(true);
  });

  it('returns true when a cost item name matches the search', () => {
    expect(matchesSearch('shampoo', 'quest-hygiene', 'therapist', mockQuests, mockItems)).toBe(true);
  });

  it('returns false when no cost item matches the search', () => {
    expect(matchesSearch('xyz', 'quest-hygiene', 'therapist', mockQuests, mockItems)).toBe(false);
  });

  it('matches case-insensitively', () => {
    expect(matchesSearch('SHAMPOO', 'quest-hygiene', 'therapist', mockQuests, mockItems)).toBe(true);
    expect(matchesSearch('Soap', 'quest-hygiene', 'therapist', mockQuests, mockItems)).toBe(true);
  });

  it('returns false for quest with empty cost array', () => {
    expect(matchesSearch('shampoo', 'quest-empty', 'therapist', mockQuests, mockItems)).toBe(false);
  });

  it('returns false when quest does not exist', () => {
    expect(matchesSearch('shampoo', 'quest-missing', 'therapist', mockQuests, mockItems)).toBe(false);
  });

  it('returns false for unknown trader key with no matching quests', () => {
    expect(matchesSearch('bandage', 'quest-hygiene', 'unknowntrader', mockQuests, mockItems)).toBe(false);
  });
});
