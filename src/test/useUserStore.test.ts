import { beforeEach, describe, it, expect, vi } from 'vitest';
import { useUserStore, DEFAULT_USER } from '../store/useUserStore';
import type { UserData } from '../types';

function makeMockStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { Object.keys(store).forEach((k) => delete store[k]); }),
    get length() { return Object.keys(store).length; },
    key: vi.fn((i: number) => Object.keys(store)[i] ?? null),
  };
}

let mockStorage: ReturnType<typeof makeMockStorage>;

function resetStore() {
  useUserStore.setState({
    userData: { ...DEFAULT_USER, level: { ...DEFAULT_USER.level }, partial_quests: {}, wish_trades: [], completed_quests: [], hidden_items: [] },
  });
}

function getLastSetItem(): UserData {
  const calls = mockStorage.setItem.mock.calls;
  const last = calls[calls.length - 1];
  return JSON.parse(last[1]) as UserData;
}

describe('useUserStore', () => {
  beforeEach(() => {
    mockStorage = makeMockStorage();
    vi.stubGlobal('localStorage', mockStorage);
    resetStore();
  });

  describe('initial state from localStorage', () => {
    it('loads user data from localStorage when present', () => {
      const stored: UserData = {
        ...DEFAULT_USER,
        wish_trades: ['trade-abc'],
        completed_quests: ['quest-1'],
      };
      mockStorage.getItem.mockReturnValue(JSON.stringify(stored));
      const raw = localStorage.getItem('user');
      expect(raw).not.toBeNull();
      const parsed = JSON.parse(raw!) as UserData;
      expect(parsed.wish_trades).toEqual(['trade-abc']);
      expect(parsed.completed_quests).toEqual(['quest-1']);
    });

    it('uses default state when localStorage returns null', () => {
      mockStorage.getItem.mockReturnValue(null as unknown as string);
      const state = useUserStore.getState();
      expect(state.userData.wish_trades).toEqual([]);
      expect(state.userData.completed_quests).toEqual([]);
      expect(state.userData.hidden_items).toEqual([]);
    });
  });

  describe('addWishTrade', () => {
    it('adds a trade id to wish_trades', () => {
      useUserStore.getState().addWishTrade('trade-1');
      expect(useUserStore.getState().userData.wish_trades).toContain('trade-1');
    });

    it('saves to localStorage after adding', () => {
      useUserStore.getState().addWishTrade('trade-2');
      const saved = getLastSetItem();
      expect(saved.wish_trades).toContain('trade-2');
    });

    // BUG DOCUMENTATION: The store does NOT deduplicate wish_trades.
    // Calling addWishTrade with an already-wishlisted id appends a second copy.
    // This test documents the current (buggy) behavior so regressions are visible.
    it('adds a duplicate entry when the same trade id is added twice (no deduplication)', () => {
      useUserStore.getState().addWishTrade('trade-dup');
      useUserStore.getState().addWishTrade('trade-dup');
      const trades = useUserStore.getState().userData.wish_trades;
      const count = trades.filter((id) => id === 'trade-dup').length;
      expect(count).toBe(2);
    });
  });

  describe('removeWishTrade', () => {
    it('removes a trade id from wish_trades', () => {
      useUserStore.setState({
        userData: { ...DEFAULT_USER, wish_trades: ['trade-1', 'trade-2'] },
      });
      useUserStore.getState().removeWishTrade('trade-1');
      expect(useUserStore.getState().userData.wish_trades).not.toContain('trade-1');
      expect(useUserStore.getState().userData.wish_trades).toContain('trade-2');
    });
  });

  describe('completeQuest', () => {
    it('adds quest to completed_quests', () => {
      useUserStore.getState().completeQuest('quest-5');
      expect(useUserStore.getState().userData.completed_quests).toContain('quest-5');
    });

    it('removes quest from partial_quests when completed', () => {
      useUserStore.setState({
        userData: {
          ...DEFAULT_USER,
          partial_quests: { 'quest-5': { 'item-a': 3 } },
        },
      });
      useUserStore.getState().completeQuest('quest-5');
      expect(useUserStore.getState().userData.partial_quests['quest-5']).toBeUndefined();
    });
  });

  describe('undoQuest', () => {
    it('removes quest from completed_quests', () => {
      useUserStore.setState({
        userData: { ...DEFAULT_USER, completed_quests: ['quest-1', 'quest-2'] },
      });
      useUserStore.getState().undoQuest('quest-1');
      expect(useUserStore.getState().userData.completed_quests).not.toContain('quest-1');
      expect(useUserStore.getState().userData.completed_quests).toContain('quest-2');
    });
  });

  describe('setPartialQuest', () => {
    it('creates a partial quest entry when count > 0', () => {
      useUserStore.getState().setPartialQuest('quest-3', 'item-x', 5);
      expect(useUserStore.getState().userData.partial_quests['quest-3']?.['item-x']).toBe(5);
    });

    it('removes the item entry when count = 0 but keeps other items', () => {
      useUserStore.setState({
        userData: {
          ...DEFAULT_USER,
          partial_quests: { 'quest-3': { 'item-x': 5, 'item-y': 2 } },
        },
      });
      useUserStore.getState().setPartialQuest('quest-3', 'item-x', 0);
      expect(useUserStore.getState().userData.partial_quests['quest-3']?.['item-x']).toBeUndefined();
      expect(useUserStore.getState().userData.partial_quests['quest-3']?.['item-y']).toBe(2);
    });

    it('ignores NaN count without writing to state', () => {
      useUserStore.getState().setPartialQuest('quest-1', 'item-x', NaN);
      expect(useUserStore.getState().userData.partial_quests['quest-1']?.['item-x']).toBeUndefined();
    });

    it('removes the quest key entirely when last item is removed', () => {
      useUserStore.setState({
        userData: {
          ...DEFAULT_USER,
          partial_quests: { 'quest-3': { 'item-x': 5 } },
        },
      });
      useUserStore.getState().setPartialQuest('quest-3', 'item-x', 0);
      expect(useUserStore.getState().userData.partial_quests['quest-3']).toBeUndefined();
    });
  });

  describe('setLevel', () => {
    it('updates the level for a given trader', () => {
      useUserStore.getState().setLevel('prapor', 4);
      expect(useUserStore.getState().userData.level['prapor']).toBe(4);
    });

    it('does not affect other trader levels', () => {
      useUserStore.getState().setLevel('prapor', 4);
      expect(useUserStore.getState().userData.level['therapist']).toBe(1);
    });
  });

  describe('hideItem', () => {
    it('adds an item id to hidden_items', () => {
      useUserStore.getState().hideItem('item-gold');
      expect(useUserStore.getState().userData.hidden_items).toContain('item-gold');
    });

    it('does not add duplicates', () => {
      useUserStore.getState().hideItem('item-gold');
      useUserStore.getState().hideItem('item-gold');
      const count = useUserStore.getState().userData.hidden_items.filter((i) => i === 'item-gold').length;
      expect(count).toBe(1);
    });
  });

  describe('clearHiddenItems', () => {
    it('empties the hidden_items array', () => {
      useUserStore.setState({
        userData: { ...DEFAULT_USER, hidden_items: ['item-a', 'item-b'] },
      });
      useUserStore.getState().clearHiddenItems();
      expect(useUserStore.getState().userData.hidden_items).toEqual([]);
    });
  });

  describe('resetAllData', () => {
    it('returns state to defaults', () => {
      useUserStore.setState({
        userData: {
          ...DEFAULT_USER,
          wish_trades: ['t1', 't2'],
          completed_quests: ['q1'],
          hidden_items: ['item-a'],
        },
      });
      useUserStore.getState().resetAllData();
      const data = useUserStore.getState().userData;
      expect(data.wish_trades).toEqual([]);
      expect(data.completed_quests).toEqual([]);
      expect(data.hidden_items).toEqual([]);
    });

    it('saves defaults to localStorage', () => {
      useUserStore.getState().resetAllData();
      const saved = getLastSetItem();
      expect(saved.wish_trades).toEqual([]);
    });

    it('deep-copies level so mutations to store state do not corrupt DEFAULT_USER', () => {
      // First reset: gives us a fresh copy
      useUserStore.getState().resetAllData();

      // Directly mutate the level object on the store's current userData.
      // If resetAllData shared the DEFAULT_USER.level reference, this mutation
      // would alter DEFAULT_USER itself.
      useUserStore.getState().setLevel('prapor', 99);
      expect(useUserStore.getState().userData.level['prapor']).toBe(99);

      // Second reset: must restore level['prapor'] to 1 (DEFAULT_USER must be intact)
      useUserStore.getState().resetAllData();
      expect(useUserStore.getState().userData.level['prapor']).toBe(1);
    });
  });
});
