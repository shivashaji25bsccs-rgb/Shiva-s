import { useEffect, useState } from 'react';
import {
  CheckCircle2, AlertTriangle, Columns, ShieldCheck, Sparkles,
  SlidersHorizontal, RotateCcw, Star, Info
} from 'lucide-react';
import { apiFetch } from '../api';

const COVERAGE_OPTIONS = [
  { key: 'accident', label: 'Accidents & emergencies' },
  { key: 'illness', label: 'Illness & hospital care' },
  { key: 'hereditary', label: 'Hereditary / hip conditions' },
  { key: 'dental', label: 'Dental illness' },
  { key: 'medication', label: 'Prescription meds' },
  { key: 'diagnostics', label: 'X-rays & lab tests' },
  { key: 'unlimited', label: 'Unlimited annual limit' },
];

export default function PlansPage({ onAskAi, onGoToClaims }) {
  const [plans, setPlans] = useState([]);
  const [pets, setPets] = useState([]);
  const [species, setSpecies] = useState('All');
  const [maxPremium, setMaxPremium] = useState('');
  const [coverage, setCoverage] = useState([]);
  const [sort, setSort] = useState('premium_asc');
  const [compareIds, setCompareIds] = useState([]);
  const [enrollPlan, setEnrollPlan] = useState(null);
  const [selectedPetId, setSelectedPetId] = useState('');
  const [recPetId, setRecPetId] = useState('');
  const [recBudget, setRecBudget] = useState('');
  const [recommendations, setRecommendations] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/pets').then((d) => {
      setPets(d.pets);
      if (d.pets.length > 0) {
        setSelectedPetId(String(d.pets[0].id));
        setRecPetId(String(d.pets[0].id));
      }
    }).catch(console.error);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (species !== 'All') params.set('species', species);
    if (maxPremium) params.set('max_premium', maxPremium);
    if (coverage.length) params.set('coverage', coverage.join(','));
    params.set('sort', sort);
    apiFetch(`/plans?${params.toString()}`)
      .then((d) => setPlans(d.plans))
      .catch(console.error);
  }, [species, maxPremium, coverage, sort]);

  const toggleCoverage = (key) => {
    setCoverage((prev) => prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);
  };

  const resetFilters = () => {
    setSpecies('All');
    setMaxPremium('');
    setCoverage([]);
    setSort('premium_asc');
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const loadRecommendations = async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (recPetId) params.set('pet_id', recPetId);
      if (recBudget) params.set('budget', recBudget);
      setRecommendations(await apiFetch(`/recommendations?${params.toString()}`));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (pets.length > 0 && !recommendations) loadRecommendations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pets]);

  const handleEnroll = async () => {
    if (!selectedPetId || !enrollPlan) return;
    await apiFetch('/policies', {
      method: 'POST',
      body: JSON.stringify({ pet_id: Number(selectedPetId), plan_id: enrollPlan.id }),
    });
    setMessage(`Sample policy "${enrollPlan.plan_name}" activated for your pet!`);
    setEnrollPlan(null);
    setTimeout(() => setMessage(''), 4500);
  };

  const comparedPlans = plans.filter((p) => compareIds.includes(p.id));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-800">Compare Insurance Plans</h1>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-paw-orange-100 text-paw-orange-700">
              Sample Data
            </span>
          </div>
          <p className="text-sm text-slate-500">
            Compare premiums, waiting periods, exclusions, and claim limits — then pick the best fit for your dog or cat.
          </p>
        </div>

        <div className="flex bg-white p-1 rounded-xl border border-paw-blue-100 self-start">
          {['All', 'Dog', 'Cat'].map((sp) => (
            <button
              key={sp}
              onClick={() => setSpecies(sp)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                species === sp ? 'bg-paw-blue-600 text-white' : 'text-slate-600 hover:bg-paw-blue-50'
              }`}
            >
              {sp === 'All' ? 'All Pets' : `${sp}s`}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-paw-mint-50 border border-paw-mint-200 text-paw-mint-700 text-sm font-medium">
          {message}
        </div>
      )}

      {/* Filters */}
      <section className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-paw-blue-600" /> Filter Plans
          </h2>
          <button
            onClick={resetFilters}
            className="text-xs font-semibold text-paw-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Monthly budget: {maxPremium ? `up to $${maxPremium}` : 'any'}
            </label>
            <input
              type="range" min="25" max="70" step="5" value={maxPremium || 70}
              onChange={(e) => setMaxPremium(e.target.value === '70' ? '' : e.target.value)}
              className="w-full accent-[#3B83BF] cursor-pointer"
              aria-label="Maximum monthly premium"
            />
            <div className="flex justify-between text-[10px] text-slate-400"><span>$25</span><span>$45</span><span>$70+ (any)</span></div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Sort by</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="premium_asc">Lowest monthly premium</option>
              <option value="premium_desc">Highest monthly premium</option>
              <option value="reimbursement_desc">Highest reimbursement %</option>
              <option value="waiting_asc">Shortest illness waiting period</option>
            </select>
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-600 mb-2">Coverage requirements (select any)</div>
          <div className="flex flex-wrap gap-2">
            {COVERAGE_OPTIONS.map((opt) => {
              const active = coverage.includes(opt.key);
              return (
                <button
                  key={opt.key}
                  onClick={() => toggleCoverage(opt.key)}
                  className={`text-[11px] font-semibold px-3 py-1.5 rounded-full border transition cursor-pointer ${
                    active
                      ? 'bg-paw-mint-100 border-paw-mint-400 text-paw-mint-700'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-paw-blue-50'
                  }`}
                >
                  {active ? '✓ ' : '+ '}{opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personalized Recommendations */}
      <section className="bg-gradient-to-r from-paw-mint-50 to-paw-blue-50 rounded-2xl border border-paw-mint-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Star className="w-5 h-5 text-paw-orange-500" /> Recommended for Your Pet
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Matched using your pet's species, age, medical history, and budget — with transparent reasons.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={recPetId}
              onChange={(e) => setRecPetId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-paw-blue-200 bg-white text-xs"
            >
              <option value="">No specific pet</option>
              {pets.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.species}, {p.age}y)</option>)}
            </select>
            <select
              value={recBudget}
              onChange={(e) => setRecBudget(e.target.value)}
              className="px-3 py-2 rounded-xl border border-paw-blue-200 bg-white text-xs"
            >
              <option value="">Any budget</option>
              {[30, 40, 50, 60].map((b) => <option key={b} value={b}>Up to ${b}/mo</option>)}
            </select>
            <button
              onClick={loadRecommendations}
              className="px-4 py-2 rounded-xl bg-paw-blue-600 hover:bg-paw-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              Match Plans
            </button>
          </div>
        </div>

        {error && <div className="text-xs text-rose-700">{error}</div>}

        {recommendations && (
          <div className="grid md:grid-cols-3 gap-3">
            {recommendations.recommendations.map((rec, idx) => (
              <div key={rec.id} className="bg-white rounded-xl border border-paw-blue-100 p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-paw-blue-600">{rec.provider_name}</div>
                    <div className="text-sm font-bold text-slate-800">{rec.plan_name}</div>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-paw-orange-100 text-paw-orange-700">
                    #{idx + 1} · {rec.matchScore}% match
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-800 mt-2">${rec.monthly_premium}/mo · {rec.reimbursement_pct}% back</div>
                <ul className="mt-2 space-y-1">
                  {rec.reasons.map((r) => (
                    <li key={r} className="text-[11px] text-paw-mint-700 flex gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {r}</li>
                  ))}
                </ul>
                {rec.warnings.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2">
                    {rec.warnings.map((w) => (
                      <li key={w} className="text-[11px] text-paw-orange-700 flex gap-1.5"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {w}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Plan Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {plans.length === 0 ? (
          <div className="md:col-span-3 bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No plans match these filters. Try widening your budget or removing a coverage requirement.
          </div>
        ) : plans.map((plan) => {
          const isCompared = compareIds.includes(plan.id);
          return (
            <div key={plan.id} className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="text-xs font-semibold text-paw-blue-600">{plan.provider_name}</div>
                    <h3 className="text-lg font-bold text-slate-800">{plan.plan_name}</h3>
                  </div>
                  {plan.badge && (
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      plan.badge === 'Affordable' ? 'bg-paw-mint-100 text-paw-mint-700' :
                      plan.badge === 'Comprehensive' ? 'bg-paw-blue-100 text-paw-blue-700' :
                      'bg-paw-orange-100 text-paw-orange-700'
                    }`}>
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-3xl font-extrabold text-slate-800">${plan.monthly_premium}</span>
                  <span className="text-xs text-slate-500">/mo (${plan.annual_premium}/yr)</span>
                </div>
                <div className="text-[11px] text-slate-500 mb-4">
                  For {plan.species_supported === 'Both' ? 'dogs & cats' : `${plan.species_supported}s`}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-paw-blue-50/60 p-3 rounded-xl mb-4">
                  <div><span className="text-slate-500">Deductible:</span> <strong>${plan.deductible}</strong></div>
                  <div><span className="text-slate-500">Reimburse:</span> <strong>{plan.reimbursement_pct}%</strong></div>
                  <div><span className="text-slate-500">Annual Limit:</span> <strong>{plan.annual_limit}</strong></div>
                  <div><span className="text-slate-500">Wait (Acc/Ill):</span> <strong>{plan.waiting_period_accident_days}d / {plan.waiting_period_illness_days}d</strong></div>
                </div>

                {plan.waiting_period_specific && (
                  <div className="text-[11px] text-paw-orange-700 bg-paw-orange-50 rounded-lg px-2.5 py-1.5 mb-3">
                    <strong>Specific treatment waits:</strong> {plan.waiting_period_specific}
                  </div>
                )}

                <div className="space-y-1.5 mb-3">
                  <div className="text-xs font-semibold text-slate-700">Covered:</div>
                  {plan.medical_coverage.slice(0, 3).map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-paw-mint-500 shrink-0" /> {item}
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-700">Key Exclusions:</div>
                  {plan.exclusions.slice(0, 2).map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-slate-500">
                      <AlertTriangle className="w-3.5 h-3.5 text-paw-orange-500 shrink-0" /> {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-paw-blue-50 flex flex-wrap gap-2">
                <button
                  onClick={() => toggleCompare(plan.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    isCompared ? 'bg-paw-blue-50 border-paw-blue-300 text-paw-blue-700' : 'border-slate-200 text-slate-600 hover:bg-paw-blue-50'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" /> {isCompared ? 'Selected' : 'Compare'}
                </button>
                <button
                  onClick={() => onAskAi(plan.id)}
                  className="py-2 px-3 rounded-xl text-xs font-semibold bg-paw-orange-50 text-paw-orange-700 hover:bg-paw-orange-100 transition cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Explain
                </button>
                <button
                  onClick={() => setEnrollPlan(plan)}
                  className="w-full py-2 rounded-xl text-xs font-semibold bg-paw-blue-600 hover:bg-paw-blue-700 text-white transition cursor-pointer flex items-center justify-center gap-1.5"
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
        <div className="bg-white rounded-2xl border border-paw-blue-200 p-6 shadow-sm overflow-x-auto">
          <h2 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
            <Columns className="w-5 h-5 text-paw-blue-600" /> Side-by-Side Comparison
          </h2>
          <p className="text-xs text-slate-500 mb-4">Select up to 3 plans using the Compare buttons above.</p>
          <table className="w-full text-sm text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-paw-blue-100">
                <th className="py-2 pr-4 text-slate-500 font-semibold">Feature</th>
                {comparedPlans.map((p) => (
                  <th key={p.id} className="py-2 px-4 font-bold text-slate-800">{p.plan_name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-paw-blue-50 text-xs">
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Monthly / Annual</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.monthly_premium}/mo (${p.annual_premium}/yr)</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Deductible</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">${p.deductible}/yr</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Reimbursement / Co-pay</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.reimbursement_pct}% paid / {100 - p.reimbursement_pct}% you pay</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Annual Claim Limit</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4 font-semibold">{p.annual_limit}</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Accident Wait</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.waiting_period_accident_days} day(s)</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Illness Wait</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.waiting_period_illness_days} days</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Specific Treatment Waits</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.waiting_period_specific || 'None listed'}</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-slate-600">Exclusions</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.exclusions.join('; ')}</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-paw-mint-700">Advantages</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.pros.join('; ')}</td>)}</tr>
              <tr><td className="py-2.5 pr-4 font-medium text-paw-orange-700">Limitations</td>{comparedPlans.map((p) => <td key={p.id} className="py-2.5 px-4">{p.cons.join('; ')}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="p-4 rounded-2xl bg-paw-blue-50 border border-paw-blue-200 flex items-start gap-3 text-xs text-paw-blue-800">
        <Info className="w-4 h-4 text-paw-blue-600 shrink-0 mt-0.5" />
        <span>All providers, prices, and policy terms are illustrative sample data. Confirm real coverage with a licensed insurer. {onGoToClaims && 'Once enrolled, upload vet bills and submit claims from the Claims page.'}</span>
      </div>

      {/* Enroll Modal */}
      {enrollPlan && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Activate Sample Policy</h3>
            <p className="text-xs text-slate-500 mb-4">
              Choose which pet to link with <strong>{enrollPlan.provider_name} — {enrollPlan.plan_name}</strong> (${enrollPlan.monthly_premium}/mo).
            </p>
            {pets.length === 0 ? (
              <p className="text-sm text-rose-600 mb-4">Please add a pet profile first (My Pets tab).</p>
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
                <button onClick={handleEnroll} className="px-4 py-2 rounded-xl bg-paw-blue-600 text-white text-sm font-semibold cursor-pointer">Confirm</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
