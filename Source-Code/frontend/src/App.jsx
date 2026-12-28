import { useEffect, useState } from 'react';
import {
  LayoutDashboard, PawPrint, ShieldCheck, BookOpen, Receipt,
  ClipboardCheck, Bell, LogOut, Menu, X
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { apiFetch, getToken, setToken } from './api';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import PetsPage from './pages/PetsPage';
import PlansPage from './pages/PlansPage';
import GuidePage from './pages/GuidePage';
import BillsPage from './pages/BillsPage';
import ClaimsPage from './pages/ClaimsPage';
import NotificationsPage from './pages/NotificationsPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pets', label: 'My Pets', icon: PawPrint },
  { id: 'plans', label: 'Compare Plans', icon: ShieldCheck },
  { id: 'guide', label: 'Insurance Guide', icon: BookOpen },
  { id: 'bills', label: 'Vet Bills', icon: Receipt },
  { id: 'claims', label: 'Claims', icon: ClipboardCheck },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const MOBILE_TABS = ['dashboard', 'pets', 'plans', 'guide', 'claims'];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [guidePlanId, setGuidePlanId] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const refreshUnread = () => {
    apiFetch('/notifications')
      .then((d) => setUnreadCount((d.notifications || []).filter((n) => !n.is_read).length))
      .catch(() => {});
  };

  useEffect(() => {
    if (!getToken()) {
      setCheckingAuth(false);
      return;
    }
    apiFetch('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (user) refreshUnread();
  }, [user]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let listener;
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      } else if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
      } else if (canGoBack) {
        window.history.back();
      } else {
        CapacitorApp.exitApp();
      }
    }).then((handle) => { listener = handle; });
    return () => { listener?.remove(); };
  }, [activeTab, mobileMenuOpen]);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setUnreadCount(0);
    setActiveTab('dashboard');
  };

  const navigate = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (checkingAuth) {
    return <div className="min-h-screen flex items-center justify-center text-paw-blue-700 font-semibold">Loading PawCover...</div>;
  }

  if (!user) {
    return <AuthPage onAuthSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-[#F7FBFE] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden bg-white border-b border-paw-blue-100 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2 font-bold text-paw-blue-700 text-lg">
          <ShieldCheck className="w-6 h-6 text-paw-blue-600" /> PawCover
        </div>
        <button
          aria-label="Toggle menu"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-600"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} md:flex md:w-64 md:flex-col bg-white border-r border-paw-blue-100 p-4 justify-between shrink-0 md:sticky md:top-0 md:h-screen`}>
        <div>
          <div className="hidden md:flex items-center gap-2.5 px-3 py-2 mb-6">
            <div className="bg-paw-blue-600 p-2 rounded-xl text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold text-slate-800 tracking-tight">PawCover</span>
          </div>

          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active ? 'bg-paw-blue-50 text-paw-blue-700' : 'text-slate-600 hover:bg-paw-blue-50/60'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-paw-blue-600' : 'text-slate-400'}`} />
                    {item.label}
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-paw-orange-500 text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-paw-blue-50 mt-6">
          <div className="px-3 mb-3">
            <div className="text-xs font-bold text-slate-800 truncate">{user.name}</div>
            <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 max-w-6xl w-full mx-auto">
        {activeTab === 'dashboard' && <DashboardPage user={user} onNavigate={navigate} />}
        {activeTab === 'pets' && <PetsPage onRecommend={(petId) => { setGuidePlanId(''); navigate('plans'); }} />}
        {activeTab === 'plans' && (
          <PlansPage
            onAskAi={(planId) => { setGuidePlanId(String(planId)); navigate('guide'); }}
            onGoToClaims={() => navigate('claims')}
          />
        )}
        {activeTab === 'guide' && <GuidePage initialPlanId={guidePlanId} />}
        {activeTab === 'bills' && <BillsPage />}
        {activeTab === 'claims' && <ClaimsPage onGoToBills={() => navigate('bills')} />}
        {activeTab === 'notifications' && <NotificationsPage onChanged={refreshUnread} />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-paw-blue-100 flex justify-around py-1.5 z-40 shadow-[0_-4px_16px_rgba(30,52,72,0.06)]"
      >
        {MOBILE_TABS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id);
          const Icon = item.icon;
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => navigate(id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                active ? 'text-paw-blue-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.label.split(' ')[0]}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
