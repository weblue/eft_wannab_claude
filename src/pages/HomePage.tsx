import { useEffect, useMemo } from 'react';
import { useUserStore } from '../store/useUserStore';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from '../components/common/ItemIcon';

// ─── Compact Grid ─────────────────────────────────────────────────────────────

function CompactWishlist() {
  const { userData, hideItem } = useUserStore();
  const { idTrades, items } = useGameStore();

  const countById = useMemo(() => {
    const acc: Record<string, number> = {};
    for (const tid of userData.wish_trades) {
      for (const c of idTrades[tid]?.cost ?? []) {
        acc[c.id] = (acc[c.id] ?? 0) + Number(c.count);
      }
    }
    return acc;
  }, [userData.wish_trades, idTrades]);

  const visible = Object.entries(countById)
    .filter(([id]) => !userData.hidden_items.includes(id))
    .map(([id, count]) => ({ id, count }));

  if (visible.length === 0) {
    return (
      <p className="text-eft-text-muted text-sm italic">
        No items to collect.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
      {visible.map((c) => {
        const item = items[c.id];
        if (!item) return null;
        return (
          <div
            key={c.id}
            className="relative flex flex-col items-center p-1 rounded bg-eft-surface-2 border border-eft-border"
          >
            <button
              onClick={() => hideItem(c.id)}
              className="absolute top-0.5 right-0.5 w-4 h-4 flex items-center justify-center rounded text-xs leading-none text-eft-red-bright bg-black/50"
              title="Hide item"
              aria-label="Hide item"
            >
              ×
            </button>
            <ItemIcon item={item} count={c.count > 1 ? c.count : undefined} />
            <span
              className="text-xs mt-1 text-center w-full truncate text-eft-text-muted"
              title={item.name}
            >
              {item.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Normal Trade Card ─────────────────────────────────────────────────────────

function TradeCard({ tradeId }: { tradeId: string }) {
  const { removeWishTrade } = useUserStore();
  const { idTrades, items, static: staticData } = useGameStore();

  const trade = idTrades[tradeId];
  if (!trade) return null;

  const reward = items[trade.reward.id];
  const traderName = trade.trader.trader;
  const traderImg = staticData.trader_images[traderName];

  return (
    <div
      className="flex items-center gap-3 p-3 rounded flex-wrap bg-eft-surface-2 border border-eft-border"
    >
      {/* Cost items */}
      <div className="flex items-center gap-1 flex-wrap">
        {trade.cost.map((c, i) => {
          const item = items[c.id];
          if (!item) return null;
          return (
            <span key={c.id} className="flex items-center gap-1">
              {i > 0 && (
                <span className="text-eft-text-muted text-sm">+</span>
              )}
              <ItemIcon item={item} count={c.count} />
            </span>
          );
        })}
      </div>

      {/* Arrow */}
      <span className="text-eft-accent text-lg font-bold">→</span>

      {/* Reward */}
      {reward && (
        <ItemIcon item={reward} count={trade.reward.count > 1 ? trade.reward.count : undefined} />
      )}

      {/* Trader */}
      <div className="flex items-center gap-1 ml-1">
        {traderImg && (
          <img
            src={'/images/traders/' + traderImg}
            width={28}
            height={28}
            title={traderName}
            className="rounded-full object-cover"
          />
        )}
        <span className="text-xs capitalize text-eft-text-muted">
          {traderName} L{trade.trader.level}
        </span>
      </div>

      {/* Spacer + Remove */}
      <button
        onClick={() => removeWishTrade(tradeId)}
        className="ml-auto text-lg leading-none px-2 py-0.5 rounded text-eft-red-bright border border-eft-border"
        title="Remove from wishlist"
        aria-label="Remove from wishlist"
      >
        ×
      </button>
    </div>
  );
}

// ─── Quest Card ───────────────────────────────────────────────────────────────

function QuestCard({ questId }: { questId: string }) {
  const { userData, setPartialQuest, completeQuest } = useUserStore();
  const { idQuests, items, static: staticData } = useGameStore();

  const quest = idQuests[questId];
  if (!quest) return null;

  const traderImg = staticData.trader_images[quest.trader];

  return (
    <div
      className="p-3 rounded flex flex-col gap-2 bg-eft-surface-2 border border-eft-border"
    >
      {/* Quest name */}
      <div className="flex items-center gap-2">
        {traderImg && (
          <img
            src={'/images/traders/' + traderImg}
            width={24}
            height={24}
            title={quest.trader}
            className="rounded-full object-cover flex-shrink-0"
          />
        )}
        <span className="text-sm font-semibold text-eft-text">
          {quest.wiki ? (
            <a
              href={quest.wiki}
              target="_blank"
              rel="noopener noreferrer"
              className="text-eft-accent hover:underline"
            >
              {quest.name}
            </a>
          ) : (
            quest.name
          )}
        </span>
      </div>

      {/* Cost items */}
      {quest.cost.length > 0 && (
        <div className="flex flex-col gap-1">
          {quest.cost.map((c) => {
            const item = items[c.id];
            const current = userData.partial_quests[questId]?.[c.id] ?? 0;
            const max = Number(c.count);
            return (
              <div key={c.id} className="flex items-center gap-2">
                <ItemIcon item={item} size={36} />
                <input
                  type="number"
                  min={0}
                  max={max}
                  value={current}
                  aria-label={`${item?.name ?? 'Item'} count`}
                  onChange={(e) => {
                    const val = Math.min(max, Math.max(0, Number(e.target.value)));
                    setPartialQuest(questId, c.id, val);
                  }}
                  className="w-14 text-center rounded px-1 py-0.5 text-sm bg-eft-surface border border-eft-border text-eft-text"
                />
                <span className="text-xs text-eft-text-muted">
                  of {c.count}
                  {item && <span className="ml-1">{item.name}</span>}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Done button */}
      <button
        onClick={() => completeQuest(questId)}
        className="self-end text-xs px-3 py-1 rounded font-semibold bg-eft-green text-eft-text"
      >
        Done
      </button>
    </div>
  );
}

// ─── HomePage ─────────────────────────────────────────────────────────────────

const SECTION_HEADER_CLS =
  'text-eft-accent border-b border-eft-border pb-[0.4rem] mb-3 uppercase tracking-[0.05em] text-[0.85rem] font-bold';

export default function HomePage() {
  const { userData, setCompact } = useUserStore();
  const { idTrades, static: staticData } = useGameStore();

  // Force compact on mobile — debounced to avoid excessive localStorage writes
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (window.innerWidth < 768) setCompact(true);
      }, 150);
    };
    check();
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('resize', check);
      clearTimeout(timer);
    };
  }, [setCompact]);

  // Next 5 incomplete quests from global order
  const next5 = (staticData.quest_orders?.front ?? [])
    .filter((qid) => !userData.completed_quests.includes(qid))
    .slice(0, 5);

  const wishCount = useMemo(
    () => userData.wish_trades.filter((tid) => !!idTrades[tid]).length,
    [userData.wish_trades, idTrades]
  );

  return (
    <div className="p-4 text-eft-text">
      <div className="flex flex-col md:flex-row gap-4">

        {/* ── Left: Barter Wishlist ── */}
        <div className="md:w-2/3">
          <div className={`flex items-center justify-between ${SECTION_HEADER_CLS}`}>
            <span>★ Barter Wishlist ★</span>
            <label className="flex items-center gap-2 cursor-pointer normal-case tracking-normal">
              <span className="text-xs text-eft-text-muted">Compact</span>
              <div className="relative">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={userData.compact}
                  onChange={(e) => setCompact(e.target.checked)}
                />
                <div
                  className={`w-9 h-5 rounded-full transition-colors ${userData.compact ? 'bg-eft-green' : 'bg-eft-border'}`}
                />
                <div
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform bg-eft-text ${userData.compact ? 'translate-x-4' : 'translate-x-0'}`}
                />
              </div>
            </label>
          </div>

          {wishCount === 0 ? (
            <p className="text-sm italic text-eft-text-muted">
              No wishlisted barters yet.
            </p>
          ) : userData.compact ? (
            <CompactWishlist />
          ) : (
            <div className="flex flex-col gap-2">
              {userData.wish_trades.map((tid) =>
                idTrades[tid] ? <TradeCard key={tid} tradeId={tid} /> : null
              )}
            </div>
          )}
        </div>

        {/* ── Right: Next 5 Hand-Overs ── */}
        <div className="md:w-1/3">
          <div className={SECTION_HEADER_CLS}>★ Next 5 Hand-Overs ★</div>
          {next5.length === 0 ? (
            <p className="text-sm italic text-eft-text-muted">
              All quests complete.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {next5.map((qid) => (
                <QuestCard key={qid} questId={qid} />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
