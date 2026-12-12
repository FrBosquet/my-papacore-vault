import { useState } from 'preact/hooks'
import { Tabs } from './tabs'

const TABS = ['Overview', 'Details', 'Notes'] as const

export const TabsStories = () => {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('Overview')

  return (
    <>
      <h2>Tabs:</h2>
      <div className="h-40">
        <Tabs
          tabs={TABS}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          tabContent={{
            Overview: <p>Overview content</p>,
            Details: <p>Details content</p>,
            Notes: <p>Notes content</p>,
          }}
        />
      </div>
    </>
  )
}
