import { create } from 'zustand';
import type { UserData } from '../types';

const DEFAULT_USER: UserData = {
  wish_trades: [],
  completed_quests: [],
  partial_quests: {},
  level: {
    prapor: 1,
    therapist: 1,
    skier: 1,
    peacekeeper: 1,
    mechanic: 1,
    ragman: 1,
    jaeger: 1,
    intelligence_center: 0,
    lavatory: 0,
    medstation: 0,
    nutrition_unit: 0,
    workbench: 0,
    booze_generator: 1,
  },
  compact: false,
  hidden_items: [],
};

const STORAGE_KEY = 'user';

function load(): UserData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER;
    const parsed = JSON.parse(raw) as { user_data?: UserData } | UserData;
    const data = (parsed != null && 'user_data' in parsed && parsed.user_data != null
      ? parsed.user_data
      : parsed) as Partial<UserData>;
    return {
      ...DEFAULT_USER,
      ...data,
      wish_trades: Array.isArray(data.wish_trades) ? data.wish_trades : DEFAULT_USER.wish_trades,
      completed_quests: Array.isArray(data.completed_quests) ? data.completed_quests : DEFAULT_USER.completed_quests,
      hidden_items: Array.isArray(data.hidden_items) ? data.hidden_items : DEFAULT_USER.hidden_items,
      partial_quests: (typeof data.partial_quests === 'object' && data.partial_quests !== null && !Array.isArray(data.partial_quests))
        ? data.partial_quests
        : DEFAULT_USER.partial_quests,
      level: (typeof data.level === 'object' && data.level !== null && !Array.isArray(data.level))
        ? { ...DEFAULT_USER.level, ...data.level }
        : { ...DEFAULT_USER.level },
    };
  } catch {
    return DEFAULT_USER;
  }
}

function save(data: UserData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

interface UserStore {
  userData: UserData;

  // Wishlist
  addWishTrade: (tradeId: string) => void;
  removeWishTrade: (tradeId: string) => void;

  // Quests
  completeQuest: (questId: string) => void;
  undoQuest: (questId: string) => void;
  setPartialQuest: (questId: string, itemId: string, count: number) => void;

  // Levels
  setLevel: (entity: string, level: number) => void;

  // Compact mode & hidden items
  setCompact: (compact: boolean) => void;
  hideItem: (itemId: string) => void;
  clearHiddenItems: () => void;

  // Settings
  resetAllData: () => void;
}

export const useUserStore = create<UserStore>((set) => ({
  userData: load(),

  addWishTrade(tradeId) {
    set((s) => {
      const next: UserData = {
        ...s.userData,
        wish_trades: [...s.userData.wish_trades, tradeId],
      };
      save(next);
      return { userData: next };
    });
  },

  removeWishTrade(tradeId) {
    set((s) => {
      const next: UserData = {
        ...s.userData,
        wish_trades: s.userData.wish_trades.filter((id) => id !== tradeId),
      };
      save(next);
      return { userData: next };
    });
  },

  completeQuest(questId) {
    set((s) => {
      const partialQuests = { ...s.userData.partial_quests };
      delete partialQuests[questId];
      const next: UserData = {
        ...s.userData,
        completed_quests: [...s.userData.completed_quests, questId],
        partial_quests: partialQuests,
      };
      save(next);
      return { userData: next };
    });
  },

  undoQuest(questId) {
    set((s) => {
      const next: UserData = {
        ...s.userData,
        completed_quests: s.userData.completed_quests.filter((id) => id !== questId),
      };
      save(next);
      return { userData: next };
    });
  },

  setPartialQuest(questId, itemId, count) {
    if (!Number.isFinite(count)) return;
    set((s) => {
      const partial = { ...s.userData.partial_quests };
      if (count <= 0) {
        if (partial[questId]) {
          const q = { ...partial[questId] };
          delete q[itemId];
          if (Object.keys(q).length === 0) {
            delete partial[questId];
          } else {
            partial[questId] = q;
          }
        }
      } else {
        partial[questId] = { ...(partial[questId] ?? {}), [itemId]: count };
      }
      const next: UserData = { ...s.userData, partial_quests: partial };
      save(next);
      return { userData: next };
    });
  },

  setLevel(entity, level) {
    set((s) => {
      const next: UserData = {
        ...s.userData,
        level: { ...s.userData.level, [entity]: level },
      };
      save(next);
      return { userData: next };
    });
  },

  setCompact(compact) {
    set((s) => {
      const next: UserData = { ...s.userData, compact };
      save(next);
      return { userData: next };
    });
  },

  hideItem(itemId) {
    set((s) => {
      if (s.userData.hidden_items.includes(itemId)) return s;
      const next: UserData = {
        ...s.userData,
        hidden_items: [...s.userData.hidden_items, itemId],
      };
      save(next);
      return { userData: next };
    });
  },

  clearHiddenItems() {
    set((s) => {
      const next: UserData = { ...s.userData, hidden_items: [] };
      save(next);
      return { userData: next };
    });
  },

  resetAllData() {
    set(() => {
      const next: UserData = { ...DEFAULT_USER, level: { ...DEFAULT_USER.level } };
      save(next);
      return { userData: next };
    });
  },
}));

export { DEFAULT_USER };
