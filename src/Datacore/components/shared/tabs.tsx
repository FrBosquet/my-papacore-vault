import type { JSX } from 'preact'
import { Button } from './button'

type Props<T extends readonly string[]> = {
  /** Tab names, in order. Use `as const` to type activeTab and tabContent */
  tabs: T
  activeTab: T[number]
  setActiveTab: (tab: T[number]) => void
  /** Content of each tab. Every tab stays mounted, so its state survives switching */
  tabContent: Record<T[number], JSX.Element>
}

/**
 * Row of tab buttons over the content of the active tab.
 */
export const Tabs = <T extends readonly string[]>({
  tabs,
  activeTab,
  setActiveTab,
  tabContent,
}: Props<T>) => {
  return (
    <section className="h-full flex flex-col overflow-hidden">
      <header className="flex">
        {tabs.map((tab) => (
          <Button
            variant={activeTab === tab ? 'default' : 'ghost'}
            key={tab}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </Button>
        ))}
      </header>
      <main className="flex-1 py-2 overflow-hidden">
        {tabs.map((tab) => (
          <div key={tab} className={activeTab === tab ? 'contents' : 'hidden'}>
            {tabContent[tab as T[number]]}
          </div>
        ))}
      </main>
    </section>
  )
}
