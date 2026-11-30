import type { ReactNode } from 'react'
import { BriefcaseBusiness, ChevronDown, CircleHelp, FileText, LayoutDashboard, LogOut, Sparkles, UserRound } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import './jobseeker.css'

export function JobSeekerLayout({ children, page }: { children: ReactNode; page: 'dashboard' | 'resume' | 'resumes' | 'profile' | 'matches' | 'detail' }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const email = localStorage.getItem('user_email') ?? ''
  const dashboardNavClass = ({ isActive }: { isActive: boolean }) => isActive || pathname === '/' ? 'active' : undefined

  async function handleLogout() {
    try { sessionStorage.removeItem(`matchwise:last-uploaded-resume:${email.toLowerCase()}`) } catch { /* Logout must not depend on browser storage. */ }
    try {
      await logout()
    } catch {
      // AuthContext clears local tokens even when the server cannot revoke one.
    }
    navigate('/login')
  }

  return (
    <div className="mw-app">
      <a className="mw-skip" href="#main-content">Skip to content</a>
      <aside className="mw-sidebar">
        <Link className="mw-brand" aria-label="Matchwise dashboard" to="/dashboard">
          <span className="mw-brand-mark"><Sparkles aria-hidden="true" size={16} /></span>
          <span>matchwise</span>
        </Link>
        <p className="mw-nav-label">Workspace</p>
        <nav aria-label="Job seeker navigation" className="mw-nav">
          <NavLink className={dashboardNavClass} end to="/dashboard"><LayoutDashboard aria-hidden="true" size={17} />Dashboard</NavLink>
          <NavLink to="/resume"><FileText aria-hidden="true" size={17} />My resume</NavLink>
          <NavLink to="/jobs"><BriefcaseBusiness aria-hidden="true" size={17} />Matches</NavLink>
          <NavLink to="/profile"><UserRound aria-hidden="true" size={17} />Profile</NavLink>
        </nav>
        <div className="mw-sidebar-bottom">
          <a className="mw-help" href="mailto:support@matchwise.com"><CircleHelp aria-hidden="true" size={16} />Help and support</a>
          <details className="mw-profile">
            <summary>
              <span className="mw-avatar" aria-hidden="true">{email ? email[0].toUpperCase() : 'J'}</span>
              <span className="mw-profile-copy"><strong>{email || 'Job seeker'}</strong><small>Job seeker</small></span>
              <ChevronDown aria-hidden="true" size={15} />
            </summary>
            <div className="mw-profile-menu">
              <button onClick={() => void handleLogout()} type="button"><LogOut aria-hidden="true" size={15} />Sign out</button>
            </div>
          </details>
        </div>
      </aside>
      <div className="mw-main">
        <header className="mw-topbar">
          <span>Resume intelligence for your next move</span>
          <span className="mw-market"><i aria-hidden="true" />Nepal <small>Local market</small></span>
          <details className="mw-mobile-profile">
            <summary aria-label="Account menu"><span className="mw-avatar" aria-hidden="true">{email ? email[0].toUpperCase() : 'J'}</span></summary>
            <div className="mw-mobile-account-menu">
              <button onClick={() => void handleLogout()} type="button"><LogOut aria-hidden="true" size={15} />Sign out</button>
            </div>
          </details>
        </header>
        <main className="mw-content" id="main-content" data-page={page}>{children}</main>
      </div>
      <nav aria-label="Mobile job seeker navigation" className="mw-mobile-nav">
        <NavLink className={dashboardNavClass} end to="/dashboard"><LayoutDashboard aria-hidden="true" size={18} /><span>Home</span></NavLink>
        <NavLink to="/resume"><FileText aria-hidden="true" size={18} /><span>Resume</span></NavLink>
        <NavLink to="/jobs"><BriefcaseBusiness aria-hidden="true" size={18} /><span>Matches</span></NavLink>
        <NavLink to="/profile"><UserRound aria-hidden="true" size={18} /><span>Profile</span></NavLink>
      </nav>
    </div>
  )
}
