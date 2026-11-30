import { useEffect } from 'react'
import { Check, CircleAlert, X } from 'lucide-react'

export interface ToastMessage {
  type: 'success' | 'error'
  text: string
}

export function Toast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(onClose, 4500)
    return () => window.clearTimeout(timer)
  }, [message, onClose])

  if (!message) return null

  const isSuccess = message.type === 'success'
  const Icon = isSuccess ? Check : CircleAlert

  return (
    <div
      aria-live={isSuccess ? 'polite' : 'assertive'}
      className={`fixed bottom-5 right-5 z-[100] flex max-w-[min(24rem,calc(100vw-2.5rem))] items-start gap-3 border bg-card px-4 py-3 text-sm ${isSuccess ? 'border-border' : 'border-destructive/40'}`}
      role={isSuccess ? 'status' : 'alert'}
    >
      <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${isSuccess ? 'text-primary' : 'text-destructive'}`} strokeWidth={1.5} />
      <p className="m-0 flex-1">{message.text}</p>
      <button aria-label="Dismiss notification" className="text-muted-foreground hover:text-foreground" onClick={onClose} type="button">
        <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  )
}
