import { useState, useEffect } from 'react';
import { Sparkles, Star, Settings } from 'lucide-react';
import type { TabType, UserSettings } from '../types';
import { storage } from '../utils/storage';
import { Workbench } from '../components/Workbench';
import { Favorites } from '../components/Favorites';
import { SettingsPanel } from '../components/SettingsPanel';
import { ThemeProvider } from '../hooks/useTheme';

const tabs: { id: TabType; label: string; icon: typeof Sparkles }[] = [
  { id: 'workbench', label: '工作台', icon: Sparkles },
  { id: 'favorites', label: '收藏夹', icon: Star },
  { id: 'settings', label: '设置', icon: Settings },
];

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('workbench');
  const [settings, setSettings] = useState<UserSettings | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const s = await storage.getSettings();
    setSettings(s);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'workbench':
        return <Workbench />;
      case 'favorites':
        return <Favorites />;
      case 'settings':
        return <SettingsPanel onSettingsChange={setSettings} />;
      default:
        return null;
    }
  };

  if (!settings) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ThemeProvider initialTheme={settings.theme}>
      <div className="w-full h-full flex flex-col bg-neutral-50 dark:bg-neutral-950">
        {/* Header */}
        <header className="flex-none px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                prompt小助手
              </h1>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden relative">
          {renderContent()}
        </main>

        {/* Tab Navigation */}
        <nav className="flex-none border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <div className="flex">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
                    isActive
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </ThemeProvider>
  );
}

export default App;
