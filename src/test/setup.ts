import '@testing-library/jest-dom';
import { vi, beforeEach } from 'vitest';

// Proper localStorage mock for jsdom — vi.spyOn(Storage.prototype) is unreliable
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: vi.fn((key: string) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    _reset: () => {
      store = {};
      vi.clearAllMocks();
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: false,
});

beforeEach(() => {
  localStorageMock._reset();
});
