import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PawPrint,
  ShieldCheck,
  Clock,
  ClipboardCheck,
  FileText,
  PlusCircle,
  Scale,
  Upload,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [pets, setPets] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch('/pets'),
      apiFetch('/policies'),
      apiFetch('/claims'),
      apiFetch('/bills')
    ])
      .then(([p, pol, cl, bl]) => {
        setPets(p);
        setPolicies(pol);
        setClaims(cl);
        setBills(bl);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-slate-500 text-sm">Loading dashboard...</div>;
  }

  const pendingClaims = claims.filter((c) =>
    ['Submitted', 'Under Review', 'Additional Documents Required'].includes(c.status)
  ).length;
  const approvedClaims = claims.filter((c) => ['Approved', 'Paid'].includes(c.status)).length;

  const chartData = [
    { name: 'Submitted', count: claims.filter((c) => c.status === 'Submitted').length },
    { name: 'Review', count: claims.filter((c) => c.status === 'Under Review').length },
    { name: 'Approved', count: claims.filter((c) => c.status === 'Approved').length },
    { name: 'Paid', count: claims.filter((c) => c.status === 'Paid').length }
  ];

  const stats = [
    { label: 'Registered Pets', value: pets.length, icon: PawPrint, color: 'bg-[#ECFDF5] text-[#0F766E]' },
    { label: 'Active Policies', value: policies.length, icon: ShieldCheck, color: 'bg-teal-50 text-[#0F766E]' },
    { label: 'Total Claims', value: claims.length, icon: ClipboardCheck, color: 'bg-orange-50 text-[#F97316]' },
    { label: 'Pending / Approved', value: `${pendingClaims} / ${approvedClaims}`, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Welcome back, {user?.name?.split(' ')[0]}!</h1>
          <p className="text-sm text-slate-500">Here is an overview of your pets, policies, and recent claims.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/pets"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Add a Pet
          </Link>
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFDF5] hover:bg-[#A7F3D0]/50 text-[#0F766E] text-xs font-medium border border-[#A7F3D0] transition-colors"
          >
            <Scale className="w-4 h-4" /> Compare Insurance
          </Link>
          <Link
            to="/bills"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium border border-slate-200 transition-colors"
          >
            <Upload className="w-4 h-4" /> Upload Vet Bill
          </Link>
          <Link
            to="/claims"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-medium transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" /> File a Claim
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-slate-800">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Claims Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Claim Activity Overview</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F766E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Waiting Periods */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <h2 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F97316]" /> Waiting Period Dates
          </h2>
          {policies.length === 0 ? (
            <p className="text-sm text-slate-500">No active policies yet.</p>
          ) : (
            <div className="space-y-3">
              {policies.map((pol) => {
                const pet = pets.find((p) => p.id === pol.petId);
                return (
                  <div key={pol.id} className="p-3 rounded-xl bg-[#ECFDF5]/60 border border-[#A7F3D0]/60">
                    <p className="text-sm font-semibold text-[#0F766E]">{pol.planName}</p>
                    <p className="text-xs text-slate-600">Pet: {pet?.name || 'Pet'} • {pol.provider}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Ends: <span className="font-medium text-slate-700">{pol.waitingPeriodEndDate}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Bills & Claims */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F766E]" /> Recent Vet Bills
            </h2>
            <Link to="/bills" className="text-xs font-medium text-[#0F766E] hover:underline">View all</Link>
          </div>
          {bills.length === 0 ? (
            <p className="text-sm text-slate-500">No vet bills uploaded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {bills.slice(0, 3).map((bill) => (
                <div key={bill.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{bill.title}</p>
                    <p className="text-xs text-slate-500">{bill.clinic} • {bill.date}</p>
                  </div>
                  <span className="text-sm font-semibold text-[#0F766E]">${bill.amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#F97316]" /> Recent Claim Activity
            </h2>
            <Link to="/claims" className="text-xs font-medium text-[#0F766E] hover:underline">View all</Link>
          </div>
          {claims.length === 0 ? (
            <p className="text-sm text-slate-500">No claims submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {claims.slice(0, 3).map((claim) => (
                <div key={claim.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{claim.treatmentTitle}</p>
                    <p className="text-xs text-slate-500">Submitted {claim.submittedDate} • ${claim.claimAmount.toFixed(2)}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#0F766E]">
                    {claim.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
