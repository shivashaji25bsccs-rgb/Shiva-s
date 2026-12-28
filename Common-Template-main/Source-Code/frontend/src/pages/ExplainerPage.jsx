import { useState } from 'react';
import { Sparkles, Send, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../api/client';

const QUICK_PROMPTS = [
  'What does "Waiting period: 30 days" mean?',
  'Explain deductibles and co-payments',
  'What are pre-existing condition exclusions?',
  'How do annual and per-claim limits work?'
];

export default function ExplainerPage() {
  const [question, setQuestion] = useState('');
  const [policyText, setPolicyText] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am the PawCover AI Policy Explainer. Ask me any pet insurance question or paste a confusing policy clause, and I will translate it into plain, everyday language.'
    }
  ]);
  const [loading, setLoading] = useState(false);

  const ask = async (q = question) => {
    if (!q.trim() && !policyText.trim()) return;
    const userMsg = q.trim() || `Explain this policy text: ${policyText.slice(0, 120)}...`;
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await apiFetch('/explainer', {
        method: 'POST',
        body: JSON.stringify({ question: q, policyText })
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, disclaimer: res.disclaimer }
      ]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#F97316]" /> AI Insurance Policy Explainer
        </h1>
        <p className="text-sm text-slate-500">
          Understand exclusions, waiting periods, deductibles, and claim limits in simple language.
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Important:</strong> AI-generated policy explanations are for educational purposes only and are never official insurer decisions.
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => ask(p)}
            className="px-3 py-1.5 rounded-full bg-[#ECFDF5] hover:bg-[#A7F3D0]/60 text-[#0F766E] text-xs font-medium border border-[#A7F3D0] cursor-pointer transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`p-3.5 rounded-2xl text-sm whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-[#0F766E] text-white ml-auto max-w-[80%]'
                  : 'bg-slate-50 text-slate-800 mr-auto max-w-[90%] border border-slate-100'
              }`}
            >
              {m.text}
              {m.disclaimer && (
                <p className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                  {m.disclaimer}
                </p>
              )}
            </div>
          ))}
          {loading && <p className="text-xs text-slate-400">Thinking...</p>}
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <textarea
            rows={2}
            value={policyText}
            onChange={(e) => setPolicyText(e.target.value)}
            placeholder="Optional: Paste a policy clause or document snippet here to summarize..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <div className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && ask()}
              placeholder="Ask about waiting periods, deductibles, exclusions..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              onClick={() => ask()}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" /> Explain
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
