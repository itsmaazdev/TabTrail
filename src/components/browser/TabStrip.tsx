import '@sinm/react-chrome-tabs/css/chrome-tabs.css';
import '@sinm/react-chrome-tabs/css/chrome-tabs-dark-theme.css';
import { Tabs } from '@sinm/react-chrome-tabs';
import { Plus } from 'lucide-react';
import type { Tab } from '../../types/engine';
import { currentPage, tabLabel } from '../../engine/engine';

interface TabStripProps {
  tabs: Tab[];
  activeTabId: string;
  mruOrder: string[];
  onSwitchTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onOpenTab: () => void;
}

export default function TabStrip({
  tabs,
  activeTabId,
  mruOrder,
  onSwitchTab,
  onCloseTab,
  onOpenTab,
}: TabStripProps) {
  const properties = tabs.map((tab) => {
    const page = currentPage(tab);
    return {
      id: tab.id,
      title: `${tabLabel(tab.id).replace('Tab ', '')} · ${page?.title ?? 'New Tab'}`,
      active: tab.id === activeTabId,
      isCloseIconVisible: true,
    };
  });

  return (
    <div className="bg-[#0a0d13]">
      <Tabs
        tabs={properties}
        darkMode
        draggable={false}
        onTabActive={(tabId) => onSwitchTab(tabId)}
        onTabClose={(tabId) => onCloseTab(tabId)}
        pinnedRight={
          <button
            type="button"
            onClick={onOpenTab}
            aria-label="Open a new tab"
            title="Open a new tab"
            className="ml-2 flex h-7 w-7 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Plus size={14} />
          </button>
        }
      />
      <div className="flex items-center gap-2 border-b border-white/5 px-3 py-1.5 text-[10px] text-slate-500">
        <span className="font-semibold uppercase tracking-wider">MRU</span>
        <span className="truncate text-slate-400">{mruOrder.map(tabLabel).join(' › ')}</span>
        <span className="ml-auto hidden shrink-0 text-slate-600 sm:inline">most recent first</span>
      </div>
    </div>
  );
}
