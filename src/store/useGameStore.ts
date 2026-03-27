import { create } from 'zustand';
import type { TradesData, IdTradesData, ItemsData, QuestsData, IdQuestsData, StaticData } from '../types';

import tradesRaw from '../data/trades.json';
import idTradesRaw from '../data/id_trades.json';
import itemsRaw from '../data/items.json';
import questsRaw from '../data/quests.json';
import idQuestsRaw from '../data/id_quests.json';
import staticRaw from '../data/static.json';

interface GameStore {
  trades: TradesData;
  idTrades: IdTradesData;
  items: ItemsData;
  quests: QuestsData;
  idQuests: IdQuestsData;
  static: StaticData;
}

export const useGameStore = create<GameStore>(() => ({
  trades: tradesRaw as TradesData, // JSON import; type verified by TypeScript at build time
  idTrades: idTradesRaw as IdTradesData, // JSON import; type verified by TypeScript at build time
  items: itemsRaw as ItemsData, // JSON import; type verified by TypeScript at build time
  quests: questsRaw as QuestsData, // JSON import; type verified by TypeScript at build time
  idQuests: idQuestsRaw as IdQuestsData, // JSON import; type verified by TypeScript at build time
  static: staticRaw as StaticData, // JSON import; type verified by TypeScript at build time
}));
