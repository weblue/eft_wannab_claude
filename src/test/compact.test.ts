import { describe, it, expect } from 'vitest';
import type { Trade, TraderRef } from '../types';

type IdTradesData = Record<string, Trade & { trader: TraderRef }>;

/**
 * Extracted accumulation logic from CompactWishlist in HomePage.
 *
 * The component builds a `countById` map by summing counts across ALL
 * wishlisted trades (not deduplicating). An item that appears in multiple
 * trades gets its counts added together. Hidden items are then excluded from
 * the visible list. Items with a 0 count accumulation are not stored at all
 * (they simply never appear in countById).
 *
 * This matches the production loop:
 *   for (const tid of wish_trades)
 *     for (const c of idTrades[tid]?.cost ?? [])
 *       countById[c.id] = (countById[c.id] ?? 0) + Number(c.count)
 *
 * then:
 *   visible = Object.entries(countById)
 *     .filter(([id]) => !hidden_items.includes(id))
 *     .map(([id, count]) => ({ id, count }))
 */
function getCompactItems(
  wishTrades: string[],
  idTrades: IdTradesData,
  hiddenItems: string[]
): Array<{ id: string; count: number }> {
  const countById: Record<string, number> = {};
  for (const tid of wishTrades) {
    for (const c of idTrades[tid]?.cost ?? []) {
      countById[c.id] = (countById[c.id] ?? 0) + Number(c.count);
    }
  }

  return Object.entries(countById)
    .filter(([id]) => !hiddenItems.includes(id))
    .map(([id, count]) => ({ id, count }));
}

const mockIdTrades: IdTradesData = {
  'trade-1': {
    cost: [
      { id: 'item-a', count: 3 },
      { id: 'item-b', count: 1 },
    ],
    reward: { id: 'reward-1', count: 1 },
    trader: { trader: 'Prapor', level: 1 },
  },
  'trade-2': {
    cost: [
      { id: 'item-a', count: 3 },
      { id: 'item-c', count: 5 },
    ],
    reward: { id: 'reward-2', count: 1 },
    trader: { trader: 'Prapor', level: 1 },
  },
};

describe('compact mode count accumulation', () => {
  it('sums counts for items that appear in multiple wishlisted trades', () => {
    // item-a appears in both trade-1 (count=3) and trade-2 (count=3) → total 6
    const result = getCompactItems(['trade-1', 'trade-2'], mockIdTrades, []);
    const itemA = result.find((c) => c.id === 'item-a');
    expect(itemA).toBeDefined();
    expect(itemA!.count).toBe(6);
  });

  it('collects all unique item ids from all wishlisted trades', () => {
    const result = getCompactItems(['trade-1', 'trade-2'], mockIdTrades, []);
    const ids = result.map((c) => c.id);
    expect(ids).toContain('item-a');
    expect(ids).toContain('item-b');
    expect(ids).toContain('item-c');
  });

  it('excludes hidden items from the visible list', () => {
    const result = getCompactItems(['trade-1', 'trade-2'], mockIdTrades, ['item-a']);
    const ids = result.map((c) => c.id);
    expect(ids).not.toContain('item-a');
    expect(ids).toContain('item-b');
    expect(ids).toContain('item-c');
  });

  it('skips gracefully when a trade id does not exist in idTrades', () => {
    // nonexistent-trade is not in idTrades — should not crash, just skip it
    const result = getCompactItems(['trade-1', 'nonexistent-trade'], mockIdTrades, []);
    const ids = result.map((c) => c.id);
    expect(ids).toContain('item-a');
    expect(ids).toContain('item-b');
    // item-c only comes from trade-2 which is not in this call
    expect(ids).not.toContain('item-c');
  });

  it('returns empty array when wishlist is empty', () => {
    const result = getCompactItems([], mockIdTrades, []);
    expect(result).toEqual([]);
  });

  it('returns empty array when all items are hidden', () => {
    const result = getCompactItems(
      ['trade-1', 'trade-2'],
      mockIdTrades,
      ['item-a', 'item-b', 'item-c']
    );
    expect(result).toEqual([]);
  });

  it('does not show a count badge for items with count === 1 (count > 1 check)', () => {
    // item-b only appears once with count=1; the component shows a badge only when count > 1
    const result = getCompactItems(['trade-1'], mockIdTrades, []);
    const itemB = result.find((c) => c.id === 'item-b');
    expect(itemB).toBeDefined();
    expect(itemB!.count).toBe(1);
    // Production renders: count > 1 ? count : undefined — count of 1 means no badge
    expect(itemB!.count > 1).toBe(false);
  });

  it('does show a count badge for items with accumulated count > 1', () => {
    // item-a accumulates to 6 across both trades → badge should render
    const result = getCompactItems(['trade-1', 'trade-2'], mockIdTrades, []);
    const itemA = result.find((c) => c.id === 'item-a');
    expect(itemA).toBeDefined();
    expect(itemA!.count > 1).toBe(true);
  });
});
