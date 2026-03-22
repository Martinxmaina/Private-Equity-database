import { useState, useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Building2, Users, FileBarChart, LayoutDashboard,
  BookmarkPlus, LogOut, ChevronDown, Settings
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/firms',     icon: Building2,       label: 'Firms' },
  { path: '/contacts',  icon: Users,           label: 'Contacts' },
  { path: '/lists',     icon: BookmarkPlus,    label: 'Lists' },
  { path: '/activity',  icon: FileBarChart,    label: 'Activity' },
]

export default function Layout() {
  const location = useLocation()
  const { user, signOut, devBypass } = useAuth()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [navVisible, setNavVisible] = useState(true)
  const lastScrollY = useRef(0)
  const ticking = useRef(false)

  // Hide nav on scroll down, show on scroll up
  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY
          if (currentY < 60) {
            setNavVisible(true)
          } else if (currentY > lastScrollY.current + 8) {
            setNavVisible(false)
            setUserMenuOpen(false)
          } else if (currentY < lastScrollY.current - 8) {
            setNavVisible(true)
          }
          lastScrollY.current = currentY
          ticking.current = false
        })
        ticking.current = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const initials = (user?.email?.charAt(0).toUpperCase()) ?? (devBypass ? 'D' : '?')
  const displayEmail = user?.email ?? (devBypass ? 'Dev Mode' : 'User')

  return (
    <div className="grain-overlay relative flex flex-col min-h-[100dvh] surface">

      {/* ── Floating Capsule Nav ─────────────────────────────────── */}
      <div
        className="fixed top-0 left-0 right-0 z-40 flex justify-center pt-5 px-4 pointer-events-none"
        style={{
          transform: navVisible ? 'translateY(0)' : 'translateY(-110%)',
          transition: 'transform 0.32s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <nav
          className="pointer-events-auto glass-capsule ambient-shadow rounded-full flex items-center gap-1 px-3 py-2 max-w-[940px] w-full"
          aria-label="Primary navigation"
        >
          {/* Logo */}
          <Link to="/firms" className="flex items-center gap-2.5 px-3 py-1.5 mr-2 group">
            <div className="w-7 h-7 primary-gradient rounded-full flex items-center justify-center spring-transition group-hover:scale-95 group-active:scale-90">
              <Building2 size={13} strokeWidth={2.5} className="text-[#e2e2e2]" />
            </div>
            <span
              style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
              className="font-bold text-sm text-[#131b2e]"
            >
              PE CRM
            </span>
          </Link>

          {/* Divider */}
          <div className="w-px h-5 bg-[#c6c6c6] opacity-30 mr-1 hidden sm:block" />

          {/* Nav items */}
          <div className="flex items-center flex-1 gap-0.5 overflow-x-auto scrollbar-hide">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.path)
              const Icon = item.icon
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={clsx(
                    'relative flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium spring-transition whitespace-nowrap shrink-0',
                    isActive
                      ? 'bg-[#000000] text-[#e2e2e2]'
                      : 'text-[#474747] hover:text-[#131b2e] hover:bg-[rgba(19,27,46,0.06)]'
                  )}
                >
                  <Icon
                    size={15}
                    strokeWidth={isActive ? 2.5 : 2}
                    className={isActive ? 'text-[#e2e2e2]' : 'text-[#474747]'}
                  />
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              )
            })}
          </div>

          {/* User badge */}
          <div className="relative ml-1 shrink-0">
            <button
              onClick={() => setUserMenuOpen(v => !v)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full hover:bg-[rgba(19,27,46,0.06)] spring-transition"
            >
              <div className="w-7 h-7 rounded-full bg-[#e2e7ff] flex items-center justify-center text-[11px] font-bold text-[#131b2e]">
                {initials}
              </div>
              <ChevronDown
                size={13}
                className={clsx('text-[#474747] spring-transition', userMenuOpen && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {userMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="absolute right-0 top-full mt-2 w-52 glass-capsule ambient-shadow rounded-2xl overflow-hidden"
                >
                  <div className="px-4 pt-4 pb-3 border-b border-[rgba(198,198,198,0.15)]">
                    <p className="text-[11px] font-bold text-[#474747] uppercase tracking-widest mb-1">Signed in as</p>
                    <p className="text-sm font-bold text-[#131b2e] truncate">{displayEmail}</p>
                  </div>
                  <Link
                    to="/account"
                    onClick={() => setUserMenuOpen(false)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#474747] hover:text-[#131b2e] hover:surface-low spring-transition"
                  >
                    <Settings  size={14} /> Account settings
                  </Link>
                  <button
                    onClick={() => { setUserMenuOpen(false); !devBypass && signOut() }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#474747] hover:text-[#131b2e] hover:surface-low spring-transition"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>
      </div>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <main className="flex-1 pt-24 px-4 md:px-8 lg:px-12 pb-16 max-w-[1600px] mx-auto w-full">
        <Outlet />
      </main>
    </div>
  )
}
