import type { InputHTMLAttributes, PropsWithChildren } from 'react'
import { HelpCircle, ShieldCheck, Sparkles } from 'lucide-react'
import { Input } from '@/components/ui/input'
import './auth.css'

export function AuthPageShell({ children }: PropsWithChildren) {
  return (
    <div className="auth-page">
      <header className="auth-topbar">
        <a className="auth-brand" href="/login" aria-label="Matchwise home">
          <span className="auth-brand-mark" aria-hidden="true"><Sparkles size={16} strokeWidth={1.7} /></span>
          <span>matchwise</span>
        </a>
        <a className="auth-help" href="mailto:support@matchwise.com"><HelpCircle size={15} strokeWidth={1.7} /> Need help?</a>
      </header>

      <main className="auth-main">
        <aside className="auth-story">
          <p className="auth-story-kicker">A more considered way to find work</p>
          <h2>Let your skills lead you to <em>what’s next.</em></h2>
          <p className="auth-story-copy">Build a clear profile from your resume and keep your next opportunity in focus.</p>
          <div className="auth-story-detail">
            <span>01 / 02</span>
            <span>Profile first. Better matches next.</span>
          </div>
        </aside>
        <div className="auth-content">{children}</div>
        <p className="auth-security"><ShieldCheck size={14} strokeWidth={1.7} /> Your information is safe and secure.</p>
      </main>

      <footer className="auth-footer">
        <span>© 2026 Matchwise. All rights reserved.</span>
        <span>Better matches. Brighter futures.</span>
      </footer>
    </div>
  )
}

export function AuthIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="auth-intro">
      <div className="auth-sparkle" aria-hidden="true"><Sparkles size={20} strokeWidth={1.6} /></div>
      <p className="auth-eyebrow">AI-Powered Job Matching System</p>
      <h1>{title}</h1>
      <p className="auth-subtitle">{subtitle}</p>
    </div>
  )
}

export function AuthField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <Input {...props} />
    </label>
  )
}
