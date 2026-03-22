import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Key, BookOpen, LogOut, Settings, UserCircle, ChevronRight, Shield, Bell } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import ApiKeys from './ApiKeys';
import Docs from './Docs';

export default function Account() {
  const { user, signOut, devBypass } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'profile' | 'api-keys' | 'docs'>('profile');

  const handleSignOut = async () => {
    if (!devBypass) {
      await signOut();
    }
    navigate('/login');
  };

  const displayEmail = user?.email ?? (devBypass ? 'Dev Mode User' : 'Unknown User');
  const initials = user?.email?.charAt(0).toUpperCase() ?? (devBypass ? 'D' : '?');

  return (
    <div className="flex flex-col gap-8 pb-16 fade-up max-w-5xl mx-auto w-full">
      
      {/* ── Header ──────────────────────────────────────────────── */}
      <div>
        <p className="text-[10px] font-bold text-[#474747] uppercase tracking-widest mb-2">Settings</p>
        <h1
          style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
          className="text-4xl md:text-5xl font-bold text-[#131b2e] leading-none"
        >
          Account
        </h1>
        <p className="text-[#474747] mt-3 text-sm leading-relaxed max-w-lg">
          Manage your personal details, API access, and system preferences.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        
        {/* ── Sidebar Navigation ─────────────────────────────────── */}
        <div className="w-full md:w-64 flex flex-col gap-1 shrink-0">
          {(
            [
              { id: 'profile', icon: UserCircle, label: 'Profile & Auth' },
              { id: 'api-keys', icon: Key, label: 'API Keys' },
              { id: 'docs', icon: BookOpen, label: 'Documentation' },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center justify-between w-full px-4 py-3 rounded-2xl text-sm font-medium spring-transition group',
                activeTab === tab.id
                  ? 'surface-lowest text-[#131b2e] shadow-sm'
                  : 'text-[#474747] hover:text-[#131b2e] hover:surface-low'
              )}
              style={activeTab === tab.id ? { backgroundColor: '#ffffff' } : {}}
            >
              <div className="flex items-center gap-3">
                <tab.icon size={16} className={activeTab === tab.id ? 'text-[#131b2e]' : 'text-[#474747]'} />
                {tab.label}
              </div>
              {activeTab !== tab.id && <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 spring-transition" />}
            </button>
          ))}

          <div className="my-2 border-t border-[rgba(198,198,198,0.2)]" />

          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-medium text-[#474747] hover:text-[#131b2e] hover:surface-low spring-transition"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>

        {/* ── Content Area ────────────────────────────────────────── */}
        <div className="flex-1 w-full min-w-0">
          
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <section className="surface-lowest rounded-3xl p-8" style={{ backgroundColor: '#ffffff' }}>
                <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="flex items-center gap-2 text-base font-bold text-[#131b2e] mb-6">
                  <UserCircle size={16} className="text-[#474747]" /> Personal details
                </h3>
                
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-[1.25rem] primary-gradient text-[#e2e2e2] flex items-center justify-center font-bold text-3xl shadow-md">
                    {initials}
                  </div>
                  <div>
                    <p className="font-bold text-[#131b2e] text-lg">{displayEmail.split('@')[0]}</p>
                    <p className="text-sm text-[#474747] mt-0.5">{displayEmail}</p>
                    <div className="flex mt-3 gap-2 text-[10px] font-bold text-[#474747] uppercase tracking-widest">
                      <span className="px-3 py-1 surface-high rounded-full">Admin</span>
                      {devBypass && <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full">Dev bypass active</span>}
                    </div>
                  </div>
                </div>
              </section>

              <section className="surface-lowest rounded-3xl p-8 opacity-60" style={{ backgroundColor: '#ffffff' }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="flex items-center gap-2 text-base font-bold text-[#131b2e]">
                    <Shield size={16} className="text-[#474747]" /> Security
                  </h3>
                  <span className="text-[10px] font-bold uppercase py-1 px-3 surface-high rounded-full">Coming soon</span>
                </div>
                <p className="text-sm text-[#474747]">Two-factor authentication and active sessions will be available here.</p>
              </section>

              <section className="surface-lowest rounded-3xl p-8 opacity-60" style={{ backgroundColor: '#ffffff' }}>
                <div className="flex items-center justify-between mb-4">
                  <h3 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="flex items-center gap-2 text-base font-bold text-[#131b2e]">
                    <Bell size={16} className="text-[#474747]" /> Notifications
                  </h3>
                  <span className="text-[10px] font-bold uppercase py-1 px-3 surface-high rounded-full">Coming soon</span>
                </div>
                <p className="text-sm text-[#474747]">Configure your email and push notification preferences.</p>
              </section>
            </div>
          )}

          {activeTab === 'api-keys' && (
            <div className="fade-up">
              <ApiKeys inline />
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="fade-up">
              <Docs inline />
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}
