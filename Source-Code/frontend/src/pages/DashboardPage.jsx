import { useEffect, useState } from 'react';
import {
  PawPrint, Shield, DollarSign, Receipt, Clock, FileText,
  CalendarClock, ArrowRight, ClipboardCheck, Bell, CheckCircle2, Upload
} from 'lucide-react';
import { apiFetch } from '../api';
import { DogIllustration, CatIllustration } from '../components/PetIllustrations';

const CLAIM_BADGE = {
  Submitted: 'bg-paw-blue-100 text-paw-blue-700',
  'Under Review': 'bg-paw-orange-100 text-paw-orange-700',
  Approved: 'bg-paw-mint-100 text-paw-mint-700',
  Rejected: 'bg-rose-100 text-rose-700',
  Completed: 'bg-paw-mint-200 text-paw-mint-700',
};

export default function DashboardPage({ user, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading your PawCover dashboard...</div>;
  }

  const stats = data?.stats || {
    totalPets: 0, activePolicies: 0, monthlyInsuranceExpense: 0,
    annualInsuranceExpense: 0, totalVetBills: 0, pendingClaims: 0,
    completedClaims: 0, unreadNotifications: 0,
  };

  const statCards = [
    { label: 'Registered Pets', value: stats.totalPets, icon: PawPrint, color: 'bg-paw-blue-50 text-paw-blue-700' },
    { label: 'Active Policies', value: stats.activePolicies, icon: Shield, color: 'bg-paw-mint-50 text-paw-mint-700' },
    { label: 'Monthly Premium', value: `$${Number(stats.monthlyInsuranceExpense).toFixed(2)}`, icon: DollarSign, color: 'bg-paw-orange-50 text-paw-orange-700' },
    { label: 'Total Vet Bills', value: `$${Number(stats.totalVetBills).toFixed(2)}`, icon: Receipt, color: 'bg-paw-blue-50 text-paw-blue-700' },
    { label: 'Pending Claims', value: stats.pendingClaims, icon: Clock, color: 'bg-paw-orange-50 text-paw-orange-700' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-paw-blue-600 via-paw-blue-500 to-paw-mint-500 rounded-2xl p-6 text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user.name}!</h1>
          <p className="text-white/90 text-sm mt-1">
            Your pets, sample policies, vet expenses, and claims — all in one calm place.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => onNavigate('plans')}
              className="px-4 py-2 rounded-xl bg-white text-paw-blue-700 font-semibold text-xs hover:bg-paw-blue-50 transition cursor-pointer flex items-center gap-1.5"
            >
              Compare Plans <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('claims')}
              className="px-4 py-2 rounded-xl bg-white/20 border border-white/30 text-white font-semibold text-xs hover:bg-white/30 transition cursor-pointer flex items-center gap-1.5"
            >
              <ClipboardCheck className="w-3.5 h-3.5" /> Submit a Claim
            </button>
            <button
              onClick={() => onNavigate('bills')}
              className="px-4 py-2 rounded-xl bg-white/20 border border-white/30 text-white font-semibold text-xs hover:bg-white/30 transition cursor-pointer flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Vet Bill
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <DogIllustration className="w-20 h-20" />
          <CatIllustration className="w-20 h-20" />
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="p-4 rounded-2xl border border-paw-blue-100 bg-white shadow-xs hover:shadow-md transition">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-bold text-slate-800">{c.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
            </div>
          );
        })}
      </div>

      {/* Premium & Claims summary */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Premium Payment Summary</div>
            <div className="text-xl font-extrabold text-slate-800 mt-1">
              ${Number(stats.monthlyInsuranceExpense).toFixed(2)} <span className="text-xs font-medium text-slate-500">/ month</span>
            </div>
            <div className="text-xs text-slate-500 mt-1">
              ${Number(stats.annualInsuranceExpense).toFixed(2)} estimated per year · {stats.activePolicies} active {stats.activePolicies === 1 ? 'policy' : 'policies'}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-paw-mint-50 text-paw-mint-700 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Claims Overview</div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xl font-extrabold text-paw-orange-600">{stats.pendingClaims} pending</span>
              <span className="text-sm font-bold text-paw-mint-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> {stats.completedClaims} completed
              </span>
            </div>
            <button onClick={() => onNavigate('claims')} className="text-xs text-paw-blue-600 font-semibold hover:underline mt-1 cursor-pointer">
              Track or submit claims →
            </button>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-paw-orange-50 text-paw-orange-600 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Two-column lower section */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Documents */}
        <div className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-paw-blue-600" /> Recent Veterinary Bills
            </h2>
            <button onClick={() => onNavigate('bills')} className="text-xs text-paw-blue-600 font-semibold hover:underline cursor-pointer">
              View All
            </button>
          </div>
          {data?.recentDocuments?.length ? (
            <div className="space-y-2.5">
              {data.recentDocuments.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-3 rounded-xl bg-paw-blue-50/50 border border-paw-blue-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{doc.title}</div>
                    <div className="text-xs text-slate-500">
                      {doc.pet_name} · {doc.bill_date} · {doc.category || 'Invoice'}{doc.file_name ? ` · ${doc.file_name}` : ''}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-paw-blue-700">${Number(doc.amount).toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No vet bills uploaded yet.</p>
          )}
        </div>

        {/* Active policies & renewal reminders */}
        <div className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-paw-blue-600" /> Active Policies & Renewals
            </h2>
            <button onClick={() => onNavigate('plans')} className="text-xs text-paw-blue-600 font-semibold hover:underline cursor-pointer">
              Manage Plans
            </button>
          </div>
          {data?.upcomingRenewals?.length ? (
            <div className="space-y-2.5">
              {data.upcomingRenewals.map((pol) => (
                <div key={pol.id} className="flex items-center justify-between p-3 rounded-xl bg-paw-mint-50/60 border border-paw-mint-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{pol.plan_name}</div>
                    <div className="text-xs text-slate-500">{pol.pet_name} · {pol.provider_name} · ${Number(pol.monthly_premium).toFixed(2)}/mo</div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-paw-blue-700 border border-paw-blue-200">
                    Renews {pol.renewal_date}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No active policies yet. Compare plans to enroll a pet.</p>
          )}
        </div>
      </div>

      {/* Recent Claims & Reminders */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-paw-orange-500" /> Recent Claims
            </h2>
            <button onClick={() => onNavigate('claims')} className="text-xs text-paw-blue-600 font-semibold hover:underline cursor-pointer">
              Claim History
            </button>
          </div>
          {data?.recentClaims?.length ? (
            <div className="space-y-2.5">
              {data.recentClaims.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{c.title}</div>
                    <div className="text-xs text-slate-500">{c.pet_name} · {c.submitted_date} · ${Number(c.amount).toFixed(2)}</div>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${CLAIM_BADGE[c.status] || 'bg-slate-100'}`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No claims yet.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <Bell className="w-4 h-4 text-paw-blue-600" /> Important Reminders
            </h2>
            <button onClick={() => onNavigate('notifications')} className="text-xs text-paw-blue-600 font-semibold hover:underline cursor-pointer">
              All Alerts
            </button>
          </div>
          {data?.reminders?.length ? (
            <div className="space-y-2.5">
              {data.reminders.map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-paw-orange-50/60 border border-paw-orange-100">
                  <div className="text-sm font-semibold text-slate-800">{r.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{r.message}</div>
                  {r.due_date && <div className="text-[11px] font-semibold text-paw-orange-700 mt-1">Due: {r.due_date}</div>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">You're all caught up — no unread reminders.</p>
          )}
        </div>
      </div>
    </div>
  );
}
