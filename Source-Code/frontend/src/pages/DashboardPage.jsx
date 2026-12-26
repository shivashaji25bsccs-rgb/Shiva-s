import { useEffect, useState } from 'react';
import { PawPrint, Shield, DollarSign, Receipt, Clock, FileText, CalendarClock, ArrowRight } from 'lucide-react';
import { apiFetch } from '../api';
import { DogIllustration, CatIllustration } from '../components/PetIllustrations';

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
    totalPets: 0,
    activePolicies: 0,
    monthlyInsuranceExpense: 0,
    totalVetBills: 0,
    pendingClaims: 0,
  };

  const statCards = [
    { label: 'Registered Pets', value: stats.totalPets, icon: PawPrint, color: 'bg-teal-50 text-teal-700 border-teal-100' },
    { label: 'Active Policies', value: stats.activePolicies, icon: Shield, color: 'bg-sky-50 text-sky-700 border-sky-100' },
    { label: 'Monthly Insurance', value: `$${Number(stats.monthlyInsuranceExpense).toFixed(2)}`, icon: DollarSign, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    { label: 'Total Vet Bills', value: `$${Number(stats.totalVetBills).toFixed(2)}`, icon: Receipt, color: 'bg-amber-50 text-amber-700 border-amber-100' },
    { label: 'Pending Claims', value: stats.pendingClaims, icon: Clock, color: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-teal-600 via-teal-600 to-sky-600 rounded-2xl p-6 text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user.name}!</h1>
          <p className="text-teal-100 text-sm mt-1">
            Here is a live overview of your pets, sample insurance policies, vet expenses, and claims.
          </p>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => onNavigate('plans')}
              className="px-4 py-2 rounded-xl bg-white text-teal-700 font-semibold text-xs hover:bg-teal-50 transition cursor-pointer flex items-center gap-1.5"
            >
              Compare Plans <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('ai')}
              className="px-4 py-2 rounded-xl bg-teal-500/40 text-white border border-white/30 font-semibold text-xs hover:bg-teal-500/60 transition cursor-pointer"
            >
              Ask AI Policy Guide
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
            <div key={c.label} className={`p-4 rounded-2xl border bg-white shadow-xs hover:shadow-md transition`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-bold text-slate-800">{c.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
            </div>
          );
        })}
      </div>

      {/* Two-column lower section */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Documents */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-600" /> Recently Uploaded Documents
            </h2>
            <button onClick={() => onNavigate('bills')} className="text-xs text-teal-600 font-semibold hover:underline cursor-pointer">
              View All
            </button>
          </div>
          {data?.recentDocuments?.length ? (
            <div className="space-y-2.5">
              {data.recentDocuments.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{doc.title}</div>
                    <div className="text-xs text-slate-500">
                      {doc.pet_name} • {doc.bill_date} {doc.file_name ? `• ${doc.file_name}` : ''}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-teal-700">${Number(doc.amount).toFixed(2)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No vet bills uploaded yet.</p>
          )}
        </div>

        {/* Upcoming Renewals */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-600" /> Upcoming Policy Renewals
            </h2>
            <button onClick={() => onNavigate('plans')} className="text-xs text-teal-600 font-semibold hover:underline cursor-pointer">
              Manage Plans
            </button>
          </div>
          {data?.upcomingRenewals?.length ? (
            <div className="space-y-2.5">
              {data.upcomingRenewals.map((pol) => (
                <div key={pol.id} className="flex items-center justify-between p-3 rounded-xl bg-sky-50/60 border border-sky-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">{pol.plan_name}</div>
                    <div className="text-xs text-slate-500">{pol.pet_name} • {pol.provider_name}</div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-sky-700 border border-sky-200">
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
    </div>
  );
}
