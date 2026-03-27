import { useState } from 'react';
import type { ItemInfo } from '../../types';

const DEFAULT_ICON_SIZE = 52;

interface ItemIconProps {
  item: ItemInfo | undefined;
  count?: string | number;
  size?: number;
}

export function ItemIcon({ item, count, size = DEFAULT_ICON_SIZE }: ItemIconProps) {
  const [errored, setErrored] = useState(false);
  const showCount = count !== undefined && Number(count) > 1;

  const placeholder = (
    <div
      className="bg-eft-surface-2 border border-eft-border rounded flex items-center justify-center text-eft-text-muted"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      ?
    </div>
  );

  return (
    <div className="relative inline-block" style={{ width: size, height: size }} title={item?.name}>
      {!item || errored ? (
        placeholder
      ) : (
        <img
          src={`/images/items/${item.img}`}
          alt={item.name}
          width={size}
          height={size}
          className="block rounded object-contain"
          onError={() => setErrored(true)}
        />
      )}
      {showCount && (
        <span className="absolute bottom-[2px] right-[2px] bg-black/75 text-eft-accent text-[10px] font-bold px-[3px] py-0 rounded-[2px] leading-[14px] pointer-events-none">
          ×{count}
        </span>
      )}
    </div>
  );
}
