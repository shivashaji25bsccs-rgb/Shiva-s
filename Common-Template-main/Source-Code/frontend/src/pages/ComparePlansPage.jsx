import { useEffect, useState } from 'react';
import { Check, Info, ShieldCheck, Star } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function ComparePlansPage() {
  const [plans, setPlans] = useState([]);
  const [pets, setPets] = useState([]);
  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [maxPremium, setMaxPremium] = useState(100);
  const [minCoverage, setMinCoverage] = useState(70);
  const [maxWaiting, setMaxWaiting] = useState(30);
  const [providerFilter, setProviderFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [enrollPlan, setEnrollPlan] = useState(null);
  const [selectedPetId, setSelectedPetId] = useState('');
  const [enrollMsg, setEnrollMsg] = useState('');

  useEffect(() => {
    apiFetch('/plans').then(setPlans);
    apiFetch('/pets').then((p) => {
      setPets(p);
      if (p.length > 0) setSelectedPetId(p[0].id);
    });
  }, []);

  const providers = ['all', ...new Set(plans.map((p) => p.provider))];

  const filtered = plans.filter((p) => {
    if (speciesFilter !== 'all' && !p.species.includes(speciesFilter)) return false;
    if (p.monthlyPremium > maxPremium) return false;
    if (p.coveragePercent < minCoverage) return false;
    if (p.waitingPeriodDays > maxWaiting) return false;
    if (providerFilter !== 'all' && p.provider !== providerFilter) return false;
    return true;
  });

  const toggleCompare = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleEnroll = async () => {
    if (!selectedPetId || !enrollPlan) return;
    await apiFetch('/policies', {
      method: 'POST',
      body: JSON.stringify({ petId: selectedPetId, planId: enrollPlan.id })
    });
    setEnrollMsg(`Enrolled in ${enrollPlan.planName}!`);
    setEnrollPlan(null);
    setTimeout(() => setEnrollMsg(''), 4000);
  };

  const comparedPlans = plans.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Compare Insurance Plans</h1>
          <p className="text-sm text-slate-500">Filter and compare dog and cat insurance plans side by side.</p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
          <Info className="w-4 h-4 shrink-0" />
          Sample / Demo Insurance Data (Not verified live insurer quotes)
        </div>
      </div>

      {enrollMsg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#0F766E] text-sm font-medium">
          {enrollMsg}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Pet Type</label>
          <select
            value={speciesFilter}
            onChange={(e) => setSpeciesFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="all">Dogs &amp; Cats</option>
            <option value="dog">Dogs Only</option>
            <option value="cat">Cats Only</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Max Monthly: ${maxPremium}</label>
          <input
            type="range"
            min="15"
            max="100"
            value={maxPremium}
            onChange={(e) => setMaxPremium(Number(e.target.value))}
            className="w-full accent-[#0F766E]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Min Coverage: {minCoverage}%</label>
          <select
            value={minCoverage}
            onChange={(e) => setMinCoverage(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value={70}>70%+</option>
            <option value={80}>80%+</option>
            <option value={90}>90%+</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Max Waiting Period</label>
          <select
            value={maxWaiting}
            onChange={(e) => setMaxWaiting(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value={30}>Up to 30 days</option>
            <option value={14}>Up to 14 days</option>
            <option value={5}>Up to 5 days</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Provider</label>
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            {providers.map((prov) => (
              <option key={prov} value={prov}>
                {prov === 'all' ? 'All Providers' : prov}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((plan) => {
          const isSelected = selectedIds.includes(plan.id);
          return (
            <div key={plan.id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F97316]">
                    {plan.provider} • Sample
                  </span>
                  <h3 className="text-lg font-bold text-slate-800">{plan.planName}</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {plan.rating}
                </span>
              </div>

              <div className="my-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#0F766E]">${plan.monthlyPremium}</span>
                <span className="text-xs text-slate-500">/mo (${plan.annualPremium}/yr)</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-[#ECFDF5]/60 p-3 rounded-xl mb-3">
                <div><span className="text-slate-500">Coverage:</span> <strong>{plan.coveragePercent}%</strong></div>
                <div><span className="text-slate-500">Deductible:</span> <strong>${plan.deductible}</strong></div>
                <div><span className="text-slate-500">Annual Limit:</span> <strong>${plan.annualLimit.toLocaleString()}</strong></div>
                <div><span className="text-slate-500">Waiting:</span> <strong>{plan.waitingPeriodDays} days</strong></div>
              </div>

              <p className="text-xs text-slate-600 mb-3">{plan.preExistingExclusions}</p>

              <ul className="space-y-1 mb-4 flex-1">
                {plan.highlights.map((h) => (
                  <li key={h} className="text-xs text-slate-700 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#0F766E]" /> {h}
                  </li>
                ))}
              </ul>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => toggleCompare(plan.id)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#ECFDF5] border-[#0F766E] text-[#0F766E]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {isSelected ? 'Selected' : 'Compare'}
                </button>
                <button
                  onClick={() => setEnrollPlan(plan)}
                  className="flex-1 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold cursor-pointer"
                >
                  Select Plan
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Side-by-Side Comparison Table */}
      {comparedPlans.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm overflow-x-auto">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0F766E]" /> Side-by-Side Comparison
          </h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-xs">
                <th className="py-2 pr-4">Feature</th>
                {comparedPlans.map((p) => (
                  <th key={p.id} className="py-2 px-4 text-slate-800 font-bold">{p.planName}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Provider</td>
                {comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.provider}</td>)}
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Monthly / Annual</td>
                {comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.monthlyPremium}/mo (${p.annualPremium}/yr)</td>)}
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Reimbursement / Co-pay</td>
                {comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.coveragePercent}% / {p.copayPercent}%</td>)}
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Deductible</td>
                {comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.deductible}</td>)}
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Annual / Per-Claim Limit</td>
                {comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.annualLimit.toLocaleString()} / ${p.perClaimLimit.toLocaleString()}</td>)}
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Waiting Period</td>
                {comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.waitingPeriodDays} days</td>)}
              </tr>
              <tr>
                <td className="py-2.5 font-medium text-slate-600">Accident &amp; Illness</td>
                {comparedPlans.map((p) => (
                  <td key={p.id} className="py-2.5 px-4">
                    {p.accidentCoverage ? 'Accident' : ''} {p.illnessCoverage ? '& Illness' : 'Only'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Enroll Modal */}
      {enrollPlan && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">Activate {enrollPlan.planName}</h3>
            <p className="text-xs text-slate-500">Choose which pet to cover with this sample plan:</p>
            {pets.length === 0 ? (
              <p className="text-sm text-red-600">Please add a pet in My Pets first.</p>
            ) : (
              <select
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                {pets.map((pet) => (
                  <option key={pet.id} value={pet.id}>{pet.name} ({pet.species})</option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEnrollPlan(null)} className="px-4 py-2 rounded-xl border text-sm cursor-pointer">
                Cancel
              </button>
              <button
                onClick={handleEnroll}
                disabled={pets.length === 0}
                className="px-4 py-2 rounded-xl bg-[#0F766E] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                Confirm Selection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
