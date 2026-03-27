import { useState } from 'react';
import { useUserStore } from '../store/useUserStore';
import { useGameStore } from '../store/useGameStore';
import { ItemIcon } from '../components/common/ItemIcon';
import { formatName, WISHLIST_ICON_ADD, WISHLIST_ICON_REMOVE } from '../utils/format';
import type { Trade, CostItem } from '../types';

interface CraftCardProps {
  tradeId: string;
  trade: Trade;
}

function CraftCard({ tradeId, trade }: CraftCardProps) {
  const { userData, addWishTrade, removeWishTrade } = useUserStore();
  const { items } = useGameStore();
  const wishlisted = userData.wish_trades.includes(tradeId);

  const toggleWish = () => {
    if (wishlisted) removeWishTrade(tradeId);
    else addWishTrade(tradeId);
  };

  return (
    <div className="bg-[--color-eft-surface] border border-[--color-eft-border] rounded p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        {trade.cost.map((ci: CostItem, i: number) => (
          <span key={`${ci.id}-${i}`} className="flex items-center gap-1">
            {i > 0 && (
              <span className="text-[--color-eft-text-muted] text-xs">+</span>
            )}
            <ItemIcon item={items[ci.id]} count={Number(ci.count) > 1 ? ci.count : undefined} />
          </span>
        ))}
        <span className="text-[--color-eft-text-muted] mx-1">→</span>
        <ItemIcon
          item={items[trade.reward.id]}
          count={trade.reward.count > 1 ? trade.reward.count : undefined}
        />
        {trade.time !== undefined && (
          <span className="text-[--color-eft-text-muted] text-xs ml-1 whitespace-nowrap">
            &#9201; {trade.time}min
          </span>
        )}
        <button
          onClick={toggleWish}
          className="ml-auto text-lg leading-none"
          title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          style={{ color: wishlisted ? 'var(--color-eft-red-bright)' : 'var(--color-eft-text-muted)' }}
        >
          {wishlisted ? WISHLIST_ICON_REMOVE : WISHLIST_ICON_ADD}
        </button>
      </div>
    </div>
  );
}

interface StationSectionProps {
  station: string;
  isOpen: boolean;
  onToggle: () => void;
}

function StationSection({ station, isOpen, onToggle }: StationSectionProps) {
  const { userData, setLevel } = useUserStore();
  const { trades, static: staticData } = useGameStore();

  const isBooze = station === 'booze_generator';
  const maxLevel = staticData.max_levels?.[station] ?? 1;
  const currentLevel = userData.level[station] ?? 0;

  const crafts: Array<{ id: string; trade: Trade }> = [];

  if (isBooze) {
    const levelData = trades[station] ?? {};
    const allTrades = Object.values(levelData).reduce<Record<string, Trade>>(
      (acc, lvl) => ({ ...acc, ...lvl }),
      {}
    );
    for (const [tradeId, trade] of Object.entries(allTrades)) {
      crafts.push({ id: tradeId, trade });
    }
  } else {
    for (let lvl = 0; lvl <= currentLevel; lvl++) {
      const levelCrafts = trades[station]?.[String(lvl)] ?? {};
      for (const [tradeId, trade] of Object.entries(levelCrafts)) {
        crafts.push({ id: tradeId, trade });
      }
    }
  }

  const handleDecrease = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentLevel > 0) setLevel(station, currentLevel - 1);
  };

  const handleIncrease = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentLevel < maxLevel) setLevel(station, currentLevel + 1);
  };

  return (
    <div className="border border-[--color-eft-border] rounded mb-2 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-4 py-2 bg-[--color-eft-surface] hover:bg-[--color-eft-surface-2] transition-colors text-left"
      >
        <span className="font-semibold text-[--color-eft-text]">{formatName(station)}</span>
        <span className="flex-1" />
        {!isBooze && (
          <div className="flex items-center gap-1 text-sm text-[--color-eft-text-muted]">
            <span>Level = {currentLevel}</span>
            <button
              onClick={handleDecrease}
              disabled={currentLevel <= 0}
              className="w-6 h-6 flex items-center justify-center bg-[--color-eft-surface-2] border border-[--color-eft-border] rounded hover:border-[--color-eft-border-bright] disabled:opacity-30 text-[--color-eft-text]"
            >
              -
            </button>
            <button
              onClick={handleIncrease}
              disabled={currentLevel >= maxLevel}
              className="w-6 h-6 flex items-center justify-center bg-[--color-eft-surface-2] border border-[--color-eft-border] rounded hover:border-[--color-eft-border-bright] disabled:opacity-30 text-[--color-eft-text]"
            >
              +
            </button>
          </div>
        )}
        <span className="ml-2 text-[--color-eft-text-muted] text-xs">{isOpen ? '▼' : '►'}</span>
      </button>
      {isOpen && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4 bg-[--color-eft-bg]">
          {crafts.length === 0 ? (
            <p className="text-[--color-eft-text-muted] text-sm col-span-full">
              No crafts available at current level.
            </p>
          ) : (
            crafts.map(({ id, trade }) => (
              <CraftCard key={id} tradeId={id} trade={trade} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function CraftingPage() {
  const { static: staticData } = useGameStore();
  const [openStations, setOpenStations] = useState<string[]>(['intelligence_center']);

  const stations = ['booze_generator', ...(staticData.craft_stations ?? [])];

  const toggleStation = (station: string) => {
    setOpenStations((prev) =>
      prev.includes(station) ? prev.filter((s) => s !== station) : [...prev, station]
    );
  };

  return (
    <div className="p-4 text-[--color-eft-text]">
      <h1 className="text-xl font-bold mb-4 text-[--color-eft-accent]">Crafting</h1>
      {stations.map((station) => (
        <StationSection
          key={station}
          station={station}
          isOpen={openStations.includes(station)}
          onToggle={() => toggleStation(station)}
        />
      ))}
    </div>
  );
}
