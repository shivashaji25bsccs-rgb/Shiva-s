import { useEffect, useState } from 'react';
import {
  BookOpen, CheckCircle2, AlertTriangle, ThumbsUp, ThumbsDown,
  Info, ListChecks, Search, Sparkles
} from 'lucide-react';
import { apiFetch } from '../api';
import AiExplainerPage from './AiExplainerPage';

export default function GuidePage({ initialPlanId = '' }) {
  const [guide, setGuide] = useState(null);
  const [termQuery, setTermQuery] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState(initialPlanId ? String(initialPlanId) : '');

  useEffect(() => {
    apiFetch('/guide').then(setGuide).catch(console.error);
  }, []);

  useEffect(() => {
    if (initialPlanId) setSelectedPlanId(String(initialPlanId));
  }, [initialPlanId]);

  const terms = (guide?.terms || []).filter((t) =>
    `${t.term} ${t.simple}`.toLowerCase().includes(termQuery.toLowerCase())
  );
  const breakdowns = guide?.planBreakdowns || [];
  const plan = breakdowns.find((b) => String(b.id) === selectedPlanId) || breakdowns[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-paw-blue-600 to-paw-mint-500 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6" /> Plain-Language Insurance Guide
          </h1>
          <p className="text-sm text-white/90 mt-1">
            No jargon, no fine-print surprises. Learn what every term means and what each sample plan really covers.
          </p>
        </div>
        <span className="self-start text-[11px] font-bold px-3 py-1 rounded-full bg-white/20 border border-white/30">
          Educational · Sample Data
        </span>
      </div>

      {/* Glossary */}
      <section className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-paw-blue-600" /> Key Terms, Explained Simply
          </h2>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={termQuery}
              onChange={(e) => setTermQuery(e.target.value)}
              placeholder="Search a term (e.g. deductible)"
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs w-full sm:w-64"
            />
          </div>
        </div>

        {terms.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No matching insurance terms.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {terms.map((t) => (
              <div key={t.term} className="p-4 rounded-xl bg-paw-blue-50/50 border border-paw-blue-100">
                <div className="text-sm font-bold text-paw-blue-700">{t.term}</div>
                <p className="text-xs text-slate-700 leading-relaxed mt-1.5">{t.simple}</p>
                <p className="text-[11px] text-paw-orange-700 bg-paw-orange-50 rounded-lg px-2.5 py-1.5 mt-2">
                  <strong>Example:</strong> {t.example}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Per-plan breakdown */}
      {breakdowns.length > 0 && (
        <section className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-bold text-slate-800">What's Covered & What's Not — Plan by Plan</h2>
            <select
              value={plan?.id || ''}
              onChange={(e) => setSelectedPlanId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              {breakdowns.map((b) => (
                <option key={b.id} value={b.id}>{b.providerName} — {b.planName}</option>
              ))}
            </select>
          </div>

          {plan && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold text-slate-800">{plan.planName}</span>
                <span className="text-xs text-paw-blue-700 font-semibold">{plan.providerName}</span>
                {plan.badge && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-paw-mint-100 text-paw-mint-700">
                    {plan.badge}
                  </span>
                )}
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-paw-blue-50 text-paw-blue-700">
                  For {plan.speciesSupported === 'Both' ? 'Dogs & Cats' : `${plan.speciesSupported}s`}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-paw-mint-50 border border-paw-mint-100">
                  <h3 className="text-xs font-bold text-paw-mint-700 mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Covered
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {plan.covered.map((item) => <li key={item} className="flex gap-2"><span>•</span>{item}</li>)}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-paw-orange-50 border border-paw-orange-100">
                  <h3 className="text-xs font-bold text-paw-orange-700 mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Not Covered (Exclusions)
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {plan.notCovered.map((item) => <li key={item} className="flex gap-2"><span>•</span>{item}</li>)}
                  </ul>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-white border border-paw-mint-200">
                  <h3 className="text-xs font-bold text-paw-mint-700 mb-2 flex items-center gap-1.5">
                    <ThumbsUp className="w-4 h-4" /> Advantages
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {plan.pros.map((item) => <li key={item} className="flex gap-2"><span>+</span>{item}</li>)}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-white border border-rose-200">
                  <h3 className="text-xs font-bold text-rose-700 mb-2 flex items-center gap-1.5">
                    <ThumbsDown className="w-4 h-4" /> Limitations to Know
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {plan.cons.map((item) => <li key={item} className="flex gap-2"><span>−</span>{item}</li>)}
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-paw-blue-50 border border-paw-blue-100">
                <h3 className="text-xs font-bold text-paw-blue-700 mb-2">Important Conditions in Plain English</h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {plan.importantConditions.map((c) => (
                    <div key={c} className="text-xs text-slate-700 bg-white rounded-lg px-3 py-2 border border-paw-blue-100">
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive AI-style explainer + disclaimer */}
      <div className="p-4 rounded-2xl bg-paw-blue-50 border border-paw-blue-200 flex items-start gap-3 text-xs text-paw-blue-800">
        <Info className="w-4 h-4 text-paw-blue-600 shrink-0 mt-0.5" />
        <span>
          <strong>Sample data notice:</strong> Providers, premiums, waiting periods, and coverage shown here are illustrative examples
          for learning and comparison. Always read the official policy wording and confirm current terms with the insurer.
        </span>
      </div>

      <section className="pt-2">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-paw-orange-500" /> Ask the Policy Explainer
        </h2>
        <AiExplainerPage initialPlanId={initialPlanId} compact />
      </section>
    </div>
  );
}
