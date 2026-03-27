import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import HomePage from './pages/HomePage';
import BartersPage from './pages/BartersPage';
import CraftingPage from './pages/CraftingPage';
import QuestsPage from './pages/QuestsPage';
import SettingsPage from './pages/SettingsPage';

const NAV_TABS = [
  { to: '/', label: 'Home', end: true },
  { to: '/barters', label: 'Barters' },
  { to: '/crafting', label: 'Crafting' },
  { to: '/quests', label: 'Quests' },
  { to: '/settings', label: 'Settings' },
];

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col min-h-screen bg-eft-bg">
        {/* ── Top nav bar ── */}
        <nav
          className="sticky top-0 z-50 flex items-center border-b bg-eft-surface border-eft-border"
        >
          <div className="px-3 py-2 mr-2 font-bold tracking-widest text-sm uppercase text-eft-accent">
            EFT Wannab
          </div>
          <div className="flex overflow-x-auto">
            {NAV_TABS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  [
                    'px-5 py-3 text-sm font-medium tracking-wide uppercase transition-colors whitespace-nowrap border-b-2',
                    isActive
                      ? 'border-[--color-eft-accent] text-[--color-eft-accent]'
                      : 'border-transparent text-[--color-eft-text-muted] hover:text-[--color-eft-text]',
                  ].join(' ')
                }
              >
                {label}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* ── Page content ── */}
        <main className="flex-1 p-3 md:p-5">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/barters" element={<BartersPage />} />
            <Route path="/crafting" element={<CraftingPage />} />
            <Route path="/quests" element={<QuestsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
