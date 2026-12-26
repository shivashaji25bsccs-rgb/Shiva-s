import { useEffect, useState } from 'react';
import {
  LayoutDashboard, PawPrint, ShieldCheck, Sparkles, Receipt,
  ClipboardCheck, Bell, LogOut, Menu, X
} from 'lucide-react';
import { apiFetch, getToken, setToken } from './api';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import PetsPage from './pages/PetsPage';
import PlansPage from './pages/PlansPage';
import AiExplainerPage from './pages/AiExplainerPage';
import BillsPage from './pages/BillsPage';
import ClaimsPage from './pages/ClaimsPage';
import NotificationsPage from './pages/NotificationsPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pets', label: 'My Pets', icon: PawPrint },
  { id: 'plans', label: 'Compare Plans', icon: ShieldCheck },
  { id: 'ai', label: 'AI Policy Guide', icon: Sparkles },
  { id: 'bills', label: 'Vet Bills', icon: Receipt },
  { id: 'claims', label: 'Claims', icon: ClipboardCheck },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [aiPlanId, setAiPlanId] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const handleLogout = () => {
    setToken(null);
    setUser(null);
  };

  if (checkingAuth) {
    return <div className="min-h-screen flex items-center justify-center text-teal-700 font-semibold">Loading PawCover...</div>;
  }

  if (!user) {
    return <AuthPage onAuthSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2 font-bold text-teal-700 text-lg">
          <ShieldCheck className="w-6 h-6 text-teal-600" /> PawCover
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg text-slate-600">
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} md:flex md:w-64 md:flex-col bg-white border-r border-slate-200 p-4 justify-between shrink-0`}>
        <div>
          <div className="hidden md:flex items-center gap-2.5 px-3 py-2 mb-6">
            <div className="bg-teal-600 p-2 rounded-xl text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold text-slate-800 tracking-tight">PawCover</span>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 mt-6">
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
      <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">
        {activeTab === 'dashboard' && <DashboardPage user={user} onNavigate={setActiveTab} />}
        {activeTab === 'pets' && <PetsPage />}
        {activeTab === 'plans' && (
          <PlansPage onAskAi={(planId) => { setAiPlanId(planId); setActiveTab('ai'); }} />
        )}
        {activeTab === 'ai' && <AiExplainerPage initialPlanId={aiPlanId} />}
        {activeTab === 'bills' && <BillsPage />}
        {activeTab === 'claims' && <ClaimsPage />}
        {activeTab === 'notifications' && <NotificationsPage />}
      </main>
    </div>
  );
}
