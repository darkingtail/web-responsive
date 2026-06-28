import { useMemo, useSyncExternalStore } from 'react'
import { createResponsiveObserver } from 'web-responsive'
import { responsive, responsiveCss } from '../lib/responsive'

export default function ReactResponsiveDemo() {
  const observer = useMemo(() => createResponsiveObserver(responsive), [])
  const serverSnapshot = observer.getServerSnapshot()
  const snapshot = useSyncExternalStore(
    observer.subscribe,
    observer.getSnapshot,
    observer.getServerSnapshot,
  )

  return (
    <section className="demo-panel" aria-labelledby="react-demo-title">
      <style>{responsiveCss}</style>
      <div className="demo-heading">
        <p>React 19</p>
        <h2 id="react-demo-title">useSyncExternalStore observer</h2>
      </div>
      <div className="demo-card">
        <div>
          <span className="metric-label">Current</span>
          <strong className="metric-value">{snapshot.current ?? 'server'}</strong>
        </div>
        <div className="pill-row">
          {Object.entries(snapshot.matches).map(([key, value]) => (
            <span className={value ? 'pill active' : 'pill'} key={key}>
              {key}
            </span>
          ))}
        </div>
      </div>
      <div className="state-grid">
        <StateBlock title="matches" value={snapshot.matches} />
        <StateBlock title="only" value={snapshot.only} />
        <StateBlock title="aliases" value={snapshot.aliases} />
      </div>
      <pre>{JSON.stringify({ current: snapshot.current, ssrCurrent: serverSnapshot.current }, null, 2)}</pre>
    </section>
  )
}

function StateBlock({ title, value }: { title: string; value: Record<string, boolean> }) {
  return (
    <div className="state-block">
      <span>{title}</span>
      <div className="pill-row compact">
        {Object.entries(value).map(([key, active]) => (
          <span className={active ? 'pill active' : 'pill'} key={key}>
            {key}
          </span>
        ))}
      </div>
    </div>
  )
}
