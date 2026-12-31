import { useEffect, useState } from 'react';
import { crDigitalApi } from './api/client';
import { DashboardView } from './components/DashboardView';
import { EscalonamentosView } from './components/EscalonamentosView';
import { PiapsView } from './components/PiapsView';
import { ReunioesView } from './components/ReunioesView';
import type { HealthResponse } from './types/cr-digital';

type TabKey = 'dashboard' | 'reunioes' | 'piaps' | 'escalonamentos';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'dashboard', label: 'Dashboard KPIs' },
  { key: 'reunioes', label: 'Reuniões N1-N5' },
  { key: 'piaps', label: 'PIAPS' },
  { key: 'escalonamentos', label: 'Escalonamentos' },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    crDigitalApi
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: 'erro', servico: 'cr-digital-api', banco: 'offline' }));
  }, []);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">CR Digital</h1>
            <p className="text-xs text-slate-500">Gestão de Rotinas Industriais (N1-N5)</p>
          </div>

          <div className="text-xs text-slate-600">
            API:{' '}
            <span
              className={
                health?.status === 'ok'
                  ? 'font-semibold text-emerald-700'
                  : 'font-semibold text-red-700'
              }
            >
              {health?.status === 'ok' ? 'online' : 'offline'}
            </span>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'reunioes' && <ReunioesView />}
        {activeTab === 'piaps' && <PiapsView />}
        {activeTab === 'escalonamentos' && <EscalonamentosView />}
      </main>
    </div>
  );
}
