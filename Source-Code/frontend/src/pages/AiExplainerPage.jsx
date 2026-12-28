import { useEffect, useState } from 'react';
import { Sparkles, Info, Send } from 'lucide-react';
import { apiFetch } from '../api';

export default function AiExplainerPage({ initialPlanId = '', compact = false }) {
  const [plans, setPlans] = useState([]);
  const [pets, setPets] = useState([]);
  const [planId, setPlanId] = useState(initialPlanId ? String(initialPlanId) : '');
  const [petId, setPetId] = useState('');
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch('/plans').then((d) => setPlans(d.plans)).catch(console.error);
    apiFetch('/pets').then((d) => setPets(d.pets)).catch(console.error);
  }, []);

  const handleExplain = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const data = await apiFetch('/ai/explain', {
        method: 'POST',
        body: JSON.stringify({
          plan_id: planId ? Number(planId) : null,
          pet_id: petId ? Number(petId) : null,
          question,
        }),
      });
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPlanId) {
      handleExplain();
    }
  }, [initialPlanId]);

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {!compact && (
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-paw-blue-600" /> Policy Explainer
          </h1>
          <p className="text-sm text-slate-500">
            Ask about deductibles, waiting periods, co-payments, exclusions, or your pet's profile in plain language.
          </p>
        </div>
      )}

      <form onSubmit={handleExplain} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Select Sample Plan (Optional)</label>
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">General Insurance Terms</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.provider_name} — {p.plan_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Personalize for Pet (Optional)</label>
            <select value={petId} onChange={(e) => setPetId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">No specific pet</option>
              {pets.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.age}y {p.breed} {p.species})</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Ask a Question</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., How do deductibles and waiting periods work? What are the pros & cons?"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-paw-blue-600 hover:bg-paw-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" /> {loading ? 'Analyzing...' : 'Explain'}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {['What is a deductible?', 'How do waiting periods work?', 'What is a co-payment?', 'What are claim limits?'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => { setQuestion(q); }}
              className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-paw-blue-50 text-paw-blue-700 border border-paw-blue-100 hover:bg-paw-blue-100 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </form>

      {result && (
        <div className="space-y-4">
          {result.sections.map((sec, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs">
              <h3 className="font-bold text-paw-blue-800 mb-2">{sec.title}</h3>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{sec.body}</p>
            </div>
          ))}

          <div className="p-4 rounded-2xl bg-paw-blue-50 border border-paw-blue-200 flex items-start gap-3 text-xs text-paw-blue-900">
            <Info className="w-4 h-4 text-paw-blue-600 shrink-0 mt-0.5" />
            <span>{result.disclaimer}</span>
          </div>
        </div>
      )}
    </div>
  );
}
