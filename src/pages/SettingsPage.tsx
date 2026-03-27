import { useState } from 'react';
import { useUserStore } from '../store/useUserStore';
import { useGameStore } from '../store/useGameStore';

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-xl border-none cursor-pointer transition-colors ${checked ? 'bg-eft-green-bright' : 'bg-eft-border'}`}
    >
      <span
        className={`absolute top-[2px] w-5 h-5 rounded-full bg-white transition-all ${checked ? 'left-[22px]' : 'left-[2px]'}`}
      />
    </button>
  );
}

const SECTION_CLS = 'bg-eft-surface border border-eft-border rounded-[6px] p-5 mb-4';
const SECTION_TITLE_CLS = 'text-eft-accent uppercase tracking-[0.08em] text-[13px] font-bold border-b border-eft-border pb-2 mb-4';
const BTN_SECONDARY_CLS = 'bg-eft-surface-2 border border-eft-border text-eft-text rounded px-[14px] py-[6px] cursor-pointer text-[13px]';
const BTN_DANGER_CLS = 'bg-transparent border border-eft-red-bright text-eft-red-bright rounded px-[14px] py-[6px] cursor-pointer text-[13px]';

export default function SettingsPage() {
  const { userData, clearHiddenItems, resetAllData, setCompact } = useUserStore();
  const { items } = useGameStore();
  const [resetFeedback, setResetFeedback] = useState(false);

  const handleClearHidden = () => {
    if (window.confirm('Clear all hidden items?')) {
      clearHiddenItems();
    }
  };

  const handleResetAll = () => {
    if (window.confirm('Reset ALL data? This cannot be undone.')) {
      resetAllData();
      setResetFeedback(true);
      setTimeout(() => setResetFeedback(false), 2000);
    }
  };

  const partialQuestCount = Object.keys(userData.partial_quests ?? {}).length;

  return (
    <div className="max-w-[640px] px-4 py-6 text-eft-text">
      <h1 className="text-[20px] font-bold mb-5 text-eft-text">
        Settings
      </h1>

      {/* Section 1: Display */}
      <div className={SECTION_CLS}>
        <div className={SECTION_TITLE_CLS}>Display</div>
        <div className="flex items-center gap-3">
          <Toggle checked={userData.compact} onChange={(v) => setCompact(v)} />
          <div>
            <div className="text-[14px] font-semibold">Compact Mode</div>
            <div className="text-[12px] text-eft-text-muted mt-[2px]">
              Compact mode shows a simplified item list — great for a second screen
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Hidden Items */}
      <div className={SECTION_CLS}>
        <div className={SECTION_TITLE_CLS}>Hidden Items</div>
        <div className="text-[12px] text-eft-text-muted mb-3">
          These items are hidden from compact mode view
        </div>
        {userData.hidden_items.length === 0 ? (
          <div className="text-eft-text-muted text-[13px]">No hidden items</div>
        ) : (
          <>
            <div className="flex flex-col gap-2 mb-[14px]">
              {userData.hidden_items.map((id) => (
                <div key={id} className="flex items-center gap-[10px]">
                  <img
                    src={'/images/items/' + items[id]?.img}
                    width={32}
                    height={32}
                    className="object-contain"
                    alt={items[id]?.name ?? id}
                  />
                  <span className="text-[13px]">{items[id]?.name ?? id}</span>
                </div>
              ))}
            </div>
            <button className={BTN_SECONDARY_CLS} onClick={handleClearHidden}>
              Clear All Hidden Items
            </button>
          </>
        )}
      </div>

      {/* Section 3: Wishlist */}
      <div className={SECTION_CLS}>
        <div className={SECTION_TITLE_CLS}>Wishlist</div>
        <div className="text-[13px]">
          {userData.wish_trades.length} barters wishlisted
        </div>
      </div>

      {/* Section 4: Quest Progress */}
      <div className={SECTION_CLS}>
        <div className={SECTION_TITLE_CLS}>Quest Progress</div>
        <div className="text-[13px] mb-[6px]">
          {userData.completed_quests.length} quests completed
        </div>
        {partialQuestCount > 0 && (
          <div className="text-[13px] text-eft-text-muted">
            {partialQuestCount} quest{partialQuestCount !== 1 ? 's' : ''} with partial progress
          </div>
        )}
      </div>

      {/* Section 5: Danger Zone */}
      <div className={`bg-eft-surface border border-eft-red-bright rounded-[6px] p-5 mb-4`}>
        <div className="text-eft-red-bright uppercase tracking-[0.08em] text-[13px] font-bold border-b border-eft-red-bright pb-2 mb-4">
          Danger Zone
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <button className={BTN_DANGER_CLS} onClick={handleResetAll}>
            Reset All Data
          </button>
          {resetFeedback && (
            <span className="text-[13px] text-eft-green-bright">
              Data reset!
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
