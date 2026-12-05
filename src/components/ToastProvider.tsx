import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ToastContext } from '../toastContext'
import type { ToastOptions, ToastValue } from '../toastContext'

interface ToastItem extends ToastOptions {
  id: number
}

const DEFAULT_DURATION = 5000

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const items = useRef(new Map<number, ToastItem>())
  const nextId = useRef(1)

  const remove = useCallback((id: number, expire: boolean) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    const item = items.current.get(id)
    items.current.delete(id)
    setToasts((prev) => prev.filter((t) => t.id !== id))
    if (expire) item?.onExpire?.()
  }, [])

  const show = useCallback(
    (options: ToastOptions) => {
      const id = nextId.current++
      const item = { ...options, id }
      items.current.set(id, item)
      setToasts((prev) => [...prev.slice(-2), item]) // keep at most 3 on screen
      timers.current.set(
        id,
        setTimeout(() => remove(id, true), options.duration ?? DEFAULT_DURATION),
      )
      return id
    },
    [remove],
  )

  const dismiss = useCallback((id: number) => remove(id, false), [remove])

  // Run pending onExpire callbacks (e.g. queued deletes) if the provider itself unmounts.
  useEffect(() => {
    const pending = items.current
    const pendingTimers = timers.current
    return () => {
      pendingTimers.forEach((t) => clearTimeout(t))
      pending.forEach((item) => item.onExpire?.())
    }
  }, [])

  const value = useMemo<ToastValue>(() => ({ show, dismiss }), [show, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone ?? 'info'}`} role={t.tone === 'error' ? 'alert' : 'status'}>
            <span className="toast-message">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  t.action?.onClick()
                  remove(t.id, false)
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => remove(t.id, true)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
