import { useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useUserStore } from '../store/useUserStore';
import { ItemIcon } from '../components/common/ItemIcon';
import { formatName } from '../utils/format';
import type { QuestInfo, CostItem } from '../types';

const TRADER_ORDER = ['prapor', 'therapist', 'skier', 'peacekeeper', 'mechanic', 'ragman', 'jaeger'];

export default function QuestsPage() {
  const { quests, items, static: staticData } = useGameStore();
  const { userData, completeQuest, undoQuest, setPartialQuest } = useUserStore();
  const [openTraders, setOpenTraders] = useState<string[]>(['prapor']);
  const [search, setSearch] = useState('');

  const completedSet = useMemo(
    () => new Set(userData.completed_quests),
    [userData.completed_quests]
  );

  const toggleTrader = (trader: string) => {
    setOpenTraders((prev) =>
      prev.includes(trader) ? prev.filter((t) => t !== trader) : [...prev, trader]
    );
  };

  const matchesSearch = (questId: string, traderKey: string): boolean => {
    if (!search) return true;
    const quest = getQuest(traderKey, questId);
    if (!quest) return false;
    return quest.cost.some((c) =>
      items[c.id]?.name.toLowerCase().includes(search.toLowerCase())
    );
  };

  const getQuest = (traderKey: string, questId: string): QuestInfo | undefined => {
    return quests[traderKey]?.[questId];
  };

  const traderKeys = TRADER_ORDER.filter((t) => staticData.quest_orders[t]);

  return (
    <div className="px-4 py-4 max-w-[900px] mx-auto">
      {/* Search bar */}
      <div className="relative mb-4">
        <input
          type="text"
          placeholder="Search items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full py-2 pl-3 pr-9 bg-eft-surface-2 border border-eft-border rounded text-eft-text text-[14px] outline-none focus:border-eft-accent"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            aria-label="Clear search"
            className="absolute right-[10px] top-1/2 -translate-y-1/2 bg-transparent border-none text-eft-text-muted cursor-pointer text-base leading-none p-0"
          >
            &times;
          </button>
        )}
      </div>

      {/* Trader sections */}
      {traderKeys.map((traderKey) => {
        const questIds = staticData.quest_orders[traderKey] ?? [];
        const visibleQuestIds = questIds.filter((id) => matchesSearch(id, traderKey));
        if (search && visibleQuestIds.length === 0) return null;

        const imgFile = staticData.trader_images[traderKey];
        const isOpen = openTraders.includes(traderKey);

        return (
          <div
            key={traderKey}
            className="mb-2 border border-eft-border rounded-[6px] overflow-hidden"
          >
            {/* Accordion header */}
            <button
              onClick={() => toggleTrader(traderKey)}
              className="w-full flex items-center gap-[10px] px-[14px] py-[10px] bg-eft-surface-2 border-none cursor-pointer text-eft-text text-[15px] font-semibold"
            >
              {imgFile && (
                <img
                  src={'/images/traders/' + imgFile}
                  width={36}
                  height={36}
                  alt={traderKey}
                  className="rounded-full object-cover"
                />
              )}
              <span className="flex-1 text-left">
                {formatName(traderKey)}
              </span>
              <span className="text-eft-text-muted text-[12px]">
                {isOpen ? '▼' : '►'}
              </span>
            </button>

            {/* Quest list */}
            {isOpen && (
              <div className="p-[10px] bg-eft-surface flex flex-col gap-2">
                {(search ? visibleQuestIds : questIds).map((questId) => {
                  const quest = getQuest(traderKey, questId);
                  if (!quest) return null;
                  const isCompleted = completedSet.has(questId);
                  const isHighlighted = search ? visibleQuestIds.includes(questId) : false;

                  if (isCompleted) {
                    return (
                      <div
                        key={questId}
                        className="flex items-center justify-between px-3 py-2 bg-eft-surface-2 border border-eft-border rounded opacity-60"
                      >
                        <span className="line-through text-eft-text-muted text-[14px]">
                          {quest.name}
                        </span>
                        <button
                          onClick={() => undoQuest(questId)}
                          className="py-1 px-[10px] bg-eft-surface border border-eft-border rounded text-eft-text-muted cursor-pointer text-[12px]"
                        >
                          Undo
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={questId}
                      className={`px-3 py-[10px] bg-eft-surface-2 rounded ${isHighlighted ? 'border border-eft-accent border-l-[3px]' : 'border border-eft-border'}`}
                    >
                      {/* Quest name */}
                      <div className={`flex justify-between items-start gap-2 ${quest.cost.length > 0 ? 'mb-[10px]' : 'mb-0'}`}>
                        <span className="font-semibold text-eft-accent text-[14px]">
                          {quest.wiki ? (
                            <a
                              href={quest.wiki}
                              target="_blank"
                              rel="noreferrer"
                              className="text-eft-accent no-underline"
                            >
                              {quest.name}
                            </a>
                          ) : (
                            quest.name
                          )}
                        </span>
                        <button
                          onClick={() => completeQuest(questId)}
                          className="py-1 px-3 bg-eft-green-bright border-none rounded text-white cursor-pointer text-[12px] font-semibold whitespace-nowrap shrink-0"
                        >
                          Done
                        </button>
                      </div>

                      {/* Cost items */}
                      {quest.cost.length > 0 && (
                        <div className="flex flex-wrap gap-[10px]">
                          {quest.cost.map((cost: CostItem) => {
                            const item = items[cost.id];
                            const currentCount = userData.partial_quests[questId]?.[cost.id] ?? 0;
                            return (
                              <div
                                key={cost.id}
                                className="flex flex-col items-center gap-1 p-[6px] bg-eft-surface border border-eft-border rounded min-w-[72px]"
                              >
                                <ItemIcon item={item} />
                                <span className="text-[11px] text-eft-text-muted text-center max-w-[80px] overflow-hidden text-ellipsis whitespace-nowrap">
                                  {item?.name ?? '?'}
                                </span>
                                <div className="flex items-center gap-1 text-[12px] text-eft-text">
                                  <input
                                    type="number"
                                    min={0}
                                    max={Number(cost.count)}
                                    value={currentCount}
                                    aria-label={`${item?.name ?? 'Item'} count`}
                                    onChange={(e) => {
                                      const val = Math.min(Number(cost.count), Math.max(0, Number(e.target.value)));
                                      if (!isNaN(val)) setPartialQuest(questId, cost.id, val);
                                    }}
                                    className="w-[48px] py-[2px] px-1 bg-eft-surface-2 border border-eft-border rounded-[3px] text-eft-text text-[12px] text-center"
                                  />
                                  {Number(cost.count) > 1 && (
                                    <span className="text-eft-text-muted">of {cost.count}</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
