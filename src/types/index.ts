// ─── User State ───────────────────────────────────────────────────────────────

export interface UserData {
  wish_trades: string[];
  completed_quests: string[];
  /** { [questId]: { [itemId]: count } } */
  partial_quests: Record<string, Record<string, number>>;
  /** trader/station name → loyalty level (0 = no access) */
  level: Record<string, number>;
  compact: boolean;
  hidden_items: string[];
}

// ─── Game Data ────────────────────────────────────────────────────────────────

export interface ItemInfo {
  name: string;
  img: string;
}

export interface CostItem {
  id: string;
  count: string | number;
}

export interface TraderRef {
  trader: string;
  /** JSON data may encode level as a string in some entries */
  level: number | string;
}

export interface Trade {
  cost: CostItem[];
  reward: { id: string; count: number };
  /** present only in id_trades – which trader/station offers it */
  trader?: TraderRef;
  /** craft time in minutes (crafting only); null in JSON means no craft time */
  time?: number | null;
  /** quest ID that must be completed to unlock this trade */
  locked?: string;
}

/** trades.json: traderName → level → tradeId → Trade */
export type TradesData = Record<string, Record<string, Record<string, Trade>>>;

/** id_trades.json: tradeId → Trade (with trader guaranteed) */
export type IdTradesData = Record<string, Trade & { trader: TraderRef }>;

/** items.json: itemId → ItemInfo */
export type ItemsData = Record<string, ItemInfo>;

export interface QuestInfo {
  name: string;
  cost: CostItem[];
  wiki?: string;
}

/** quests.json: traderName → questId → QuestInfo */
export type QuestsData = Record<string, Record<string, QuestInfo>>;

/** id_quests.json: questId → QuestInfo & { trader } */
export type IdQuestsData = Record<string, QuestInfo & { trader: string }>;

export interface StaticData {
  trader_images: Record<string, string>;
  traders: string[];
  craft_stations: string[];
  /** quest_orders[trader] = ordered array of questIds; quest_orders.front = global order */
  quest_orders: Record<string, string[]>;
  max_levels: Record<string, number>;
}

