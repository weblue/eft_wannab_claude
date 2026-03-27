import { useMemo, useState } from 'react';
import { useUserStore } from '../store/useUserStore';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from '../components/common/ItemIcon';
import { formatName, WISHLIST_ICON_ADD, WISHLIST_ICON_REMOVE } from '../utils/format';
import type { Trade, CostItem } from '../types';

const TRADER_ICON_SIZE = 40;
const LEVEL_BUTTON_SIZE = 24;

interface TradeCardProps {
  tradeId: string;
  trade: Trade;
  wishlisted: boolean;
  onAddWish: (id: string) => void;
  onRemoveWish: (id: string) => void;
}

function TradeCard({ tradeId, trade, wishlisted, onAddWish, onRemoveWish }: TradeCardProps) {
  const { items } = useGameStore();

  return (
    <div className="bg-eft-surface border border-eft-border rounded-[6px] p-3 flex flex-row items-center justify-between gap-2 flex-wrap">
      <div className="flex items-center gap-[6px] flex-wrap flex-1">
        {trade.cost.map((costItem: CostItem, idx: number) => (
          <div key={`${costItem.id}-${idx}`} className="flex items-center gap-[6px]">
            {idx > 0 && (
              <span className="text-eft-text-muted text-[14px] font-semibold">
                +
              </span>
            )}
            <ItemIcon item={items[costItem.id]} count={costItem.count} />
          </div>
        ))}

        <span className="text-eft-accent text-[16px] font-bold mx-1">
          &rarr;
        </span>

        <ItemIcon
          item={items[trade.reward.id]}
          count={trade.reward.count > 1 ? trade.reward.count : undefined}
        />
      </div>

      <button
        onClick={() => (wishlisted ? onRemoveWish(tradeId) : onAddWish(tradeId))}
        title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        className={`border-none rounded px-[10px] py-1 cursor-pointer text-[16px] text-white shrink-0 ${wishlisted ? 'bg-eft-red-bright' : 'bg-eft-accent'}`}
      >
        {wishlisted ? WISHLIST_ICON_REMOVE : WISHLIST_ICON_ADD}
      </button>
    </div>
  );
}

interface TraderSectionProps {
  trader: string;
  isOpen: boolean;
  onToggle: () => void;
}

function TraderSection({ trader, isOpen, onToggle }: TraderSectionProps) {
  const { userData, addWishTrade, removeWishTrade, setLevel } = useUserStore();
  const { trades, static: staticData } = useGameStore();

  const traderImage = staticData.trader_images[trader];
  const maxLevel = staticData.max_levels[trader] ?? 4;
  const currentLevel = userData.level[trader] ?? 1;

  const wishSet = useMemo(
    () => new Set(userData.wish_trades),
    [userData.wish_trades]
  );

  const tradesToShow: Array<{ tradeId: string; trade: Trade }> = [];
  for (let lvl = 1; lvl <= currentLevel; lvl++) {
    const levelTrades = trades[trader]?.[String(lvl)] ?? {};
    for (const [tradeId, trade] of Object.entries(levelTrades)) {
      if (trade.locked && !userData.completed_quests.includes(trade.locked)) continue;
      tradesToShow.push({ tradeId, trade });
    }
  }

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentLevel > 1) setLevel(trader, currentLevel - 1);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentLevel < maxLevel) setLevel(trader, currentLevel + 1);
  };

  return (
    <div className="border border-eft-border rounded-[6px] overflow-hidden bg-eft-surface">
      <button
        onClick={onToggle}
        className={`w-full flex items-center gap-3 px-[14px] py-[10px] bg-eft-surface-2 border-none cursor-pointer text-eft-text text-left ${isOpen ? 'border-b border-eft-border' : ''}`}
      >
        {traderImage && (
          <img
            src={'/images/traders/' + traderImage}
            width={TRADER_ICON_SIZE}
            height={TRADER_ICON_SIZE}
            alt={trader}
            className="rounded shrink-0"
          />
        )}

        <span className="text-[16px] font-semibold flex-1">{formatName(trader)}</span>

        <div
          className="flex items-center gap-[6px]"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[13px] text-eft-text-muted">
            LL = {currentLevel}
          </span>
          <button
            onClick={handleDecrement}
            disabled={currentLevel <= 1}
            style={{ width: LEVEL_BUTTON_SIZE, height: LEVEL_BUTTON_SIZE }}
            className={`bg-eft-surface border border-eft-border-bright rounded-[3px] text-eft-text text-[14px] leading-none p-0 ${currentLevel <= 1 ? 'cursor-not-allowed opacity-40' : 'cursor-pointer opacity-100'}`}
          >
            -
          </button>
          <button
            onClick={handleIncrement}
            disabled={currentLevel >= maxLevel}
            style={{ width: LEVEL_BUTTON_SIZE, height: LEVEL_BUTTON_SIZE }}
            className={`bg-eft-surface border border-eft-border-bright rounded-[3px] text-eft-text text-[14px] leading-none p-0 ${currentLevel >= maxLevel ? 'cursor-not-allowed opacity-40' : 'cursor-pointer opacity-100'}`}
          >
            +
          </button>
        </div>

        <span className="text-[12px] text-eft-text-muted ml-2">
          {isOpen ? '\u25BC' : '\u25BA'}
        </span>
      </button>

      {isOpen && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4">
          {tradesToShow.length === 0 ? (
            <p className="text-eft-text-muted text-[13px] col-span-full">
              No trades available at this level.
            </p>
          ) : (
            tradesToShow.map(({ tradeId, trade }) => (
              <TradeCard
                key={tradeId}
                tradeId={tradeId}
                trade={trade}
                wishlisted={wishSet.has(tradeId)}
                onAddWish={addWishTrade}
                onRemoveWish={removeWishTrade}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function BartersPage() {
  const { static: staticData } = useGameStore();
  const [openTraders, setOpenTraders] = useState<string[]>([staticData.traders[0] ?? 'prapor']);

  const toggleTrader = (trader: string) => {
    setOpenTraders((prev) =>
      prev.includes(trader) ? prev.filter((t) => t !== trader) : [...prev, trader]
    );
  };

  return (
    <div className="p-4 flex flex-col gap-2">
      {staticData.traders.map((trader) => (
        <TraderSection
          key={trader}
          trader={trader}
          isOpen={openTraders.includes(trader)}
          onToggle={() => toggleTrader(trader)}
        />
      ))}
    </div>
  );
}
