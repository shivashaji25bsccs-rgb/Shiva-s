import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Columns, ShieldCheck, Sparkles } from 'lucide-react';
import { apiFetch } from '../api';

export default function PlansPage({ onAskAi }) {
  const [plans, setPlans] = useState([]);
  const [pets, setPets] = useState([]);
  const [filter, setFilter] = useState('All');
  const [compareIds, setCompareIds] = useState([]);
  const [enrollPlan, setEnrollPlan] = useState(null);
  const [selectedPetId, setSelectedPetId] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const q = filter === 'All' ? '' : `?species=${filter}`;
    apiFetch(`/plans${q}`).then((d) => setPlans(d.plans)).catch(console.error);
  }, [filter]);

  useEffect(() => {
    apiFetch('/pets').then((d) => {
      setPets(d.pets);
      if (d.pets.length > 0) setSelectedPetId(String(d.pets[0].id));
    }).catch(console.error);
  }, []);

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleEnroll = async () => {
    if (!selectedPetId || !enrollPlan) return;
    await apiFetch('/policies', {
      method: 'POST',
      body: JSON.stringify({ pet_id: Number(selectedPetId), plan_id: enrollPlan.id }),
    });
    setMessage(`Sample policy "${enrollPlan.plan_name}" activated!`);
    setEnrollPlan(null);
    setTimeout(() => setMessage(''), 4000);
  };

  const comparedPlans = plans.filter((p) => compareIds.includes(p.id));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800">Insurance Plan Comparison</h1>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
              Sample Data
            </span>
          </div>
          <p className="text-sm text-slate-500">Compare sample dog & cat plans side-by-side. Verify actual terms with insurers.</p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-slate-200 self-start">
          {['All', 'Dog', 'Cat'].map((sp) => (
            <button
              key={sp}
              onClick={() => setFilter(sp)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                filter === sp ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {sp === 'All' ? 'All Pets' : `${sp}s`}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {message}
        </div>
      )}

      {/* Plan Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isCompared = compareIds.includes(plan.id);
          return (
            <div key={plan.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="text-xs font-semibold text-teal-600">{plan.provider_name}</div>
                    <h3 className="text-lg font-bold text-slate-800">{plan.plan_name}</h3>
                  </div>
                  {plan.badge && (
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      plan.badge === 'Affordable' ? 'bg-emerald-100 text-emerald-700' :
                      plan.badge === 'Comprehensive' ? 'bg-sky-100 text-sky-700' :
                      'bg-teal-100 text-teal-700'
                    }`}>
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-3xl font-extrabold text-slate-800">${plan.monthly_premium}</span>
                  <span className="text-xs text-slate-500">/mo (${plan.annual_premium}/yr)</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl mb-4">
                  <div><span className="text-slate-500">Deductible:</span> <strong>${plan.deductible}</strong></div>
                  <div><span className="text-slate-500">Reimburse:</span> <strong>{plan.reimbursement_pct}%</strong></div>
                  <div><span className="text-slate-500">Annual Limit:</span> <strong>{plan.annual_limit}</strong></div>
                  <div><span className="text-slate-500">Wait (Acc/Ill):</span> <strong>{plan.waiting_period_accident_days}d / {plan.waiting_period_illness_days}d</strong></div>
                </div>

                <div className="space-y-1.5 mb-3">
                  <div className="text-xs font-semibold text-slate-700">Covered:</div>
                  {plan.medical_coverage.slice(0, 3).map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {item}
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-700">Key Exclusions:</div>
                  {plan.exclusions.slice(0, 2).map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-slate-500">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" /> {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                <button
                  onClick={() => toggleCompare(plan.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    isCompared ? 'bg-sky-50 border-sky-300 text-sky-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" /> {isCompared ? 'Selected' : 'Compare'}
                </button>
                <button
                  onClick={() => onAskAi(plan.id)}
                  className="py-2 px-3 rounded-xl text-xs font-semibold bg-teal-50 text-teal-700 hover:bg-teal-100 transition cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> AI Explain
                </button>
                <button
                  onClick={() => setEnrollPlan(plan)}
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Select Sample Plan
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Side-by-Side Comparison Table */}
      {comparedPlans.length >= 2 && (
        <div className="bg-white rounded-2xl border border-sky-200 p-6 shadow-sm overflow-x-auto">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Columns className="w-5 h-5 text-sky-600" /> Side-by-Side Comparison
          </h2>
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-4 text-slate-500 font-semibold">Feature</th>
                {comparedPlans.map((p) => (
                  <th key={p.id} className="py-2 px-4 font-bold text-slate-800">{p.plan_name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Monthly / Annual</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.monthly_premium}/mo (${p.annual_premium}/yr)</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Deductible</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.deductible}</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Reimbursement</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.reimbursement_pct}%</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Annual Limit</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.annual_limit}</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Waiting Periods</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.waiting_period_accident_days}d accident / {p.waiting_period_illness_days}d illness</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Exclusions</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.exclusions.join(', ')}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Enroll Modal */}
      {enrollPlan && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Activate Sample Policy</h3>
            <p className="text-xs text-slate-500 mb-4">
              Choose which pet to link with <strong>{enrollPlan.provider_name} — {enrollPlan.plan_name}</strong> (${enrollPlan.monthly_premium}/mo).
            </p>
            {pets.length === 0 ? (
              <p className="text-sm text-rose-600 mb-4">Please add a pet profile first.</p>
            ) : (
              <select
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm mb-4"
              >
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.species})</option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setEnrollPlan(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">Cancel</button>
              {pets.length > 0 && (
                <button onClick={handleEnroll} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold cursor-pointer">Confirm</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
