import { useEffect, useState } from 'react';
import { ClipboardCheck, Plus, FileText, AlertCircle } from 'lucide-react';
import { apiFetch } from '../api';

const STATUS_COLORS = {
  Submitted: 'bg-sky-100 text-sky-700',
  'Under Review': 'bg-amber-100 text-amber-800',
  Approved: 'bg-emerald-100 text-emerald-700',
  Rejected: 'bg-rose-100 text-rose-700',
  Completed: 'bg-teal-100 text-teal-800',
};

export default function ClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [pets, setPets] = useState([]);
  const [form, setForm] = useState({ pet_id: '', title: '', amount: '', submitted_date: '', notes: '' });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');

  const loadClaims = () => apiFetch('/claims').then((d) => setClaims(d.claims)).catch(console.error);

  useEffect(() => {
    loadClaims();
    apiFetch('/pets').then((d) => {
      setPets(d.pets);
      if (d.pets.length > 0) setForm((f) => ({ ...f, pet_id: String(d.pets[0].id) }));
    }).catch(console.error);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      for (const f of files) fd.append('documents', f);
      await apiFetch('/claims', { method: 'POST', body: fd });
      setForm({ pet_id: pets[0]?.id ? String(pets[0].id) : '', title: '', amount: '', submitted_date: '', notes: '' });
      setFiles([]);
      loadClaims();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (id, status) => {
    await apiFetch(`/claims/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadClaims();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Insurance Claims</h1>
        <p className="text-sm text-slate-500">Submit claims, attach supporting documents, and track reimbursement status.</p>
      </div>

      {/* Submit Claim Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
          <Plus className="w-4 h-4 text-teal-600" /> Submit New Claim
        </h2>
        {error && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        <div className="grid sm:grid-cols-4 gap-3">
          <select required value={form.pet_id} onChange={(e) => setForm({ ...form, pet_id: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="">Select Pet *</option>
            {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input required placeholder="Claim Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required type="number" step="0.01" placeholder="Claim Amount ($) *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required type="date" value={form.submitted_date} onChange={(e) => setForm({ ...form, submitted_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Attach Vet Bills, Prescriptions, or Receipts (PDF, JPG, PNG)</label>
            <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles(Array.from(e.target.files))} className="text-xs text-slate-500" />
          </div>
          <button type="submit" className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer">
            Submit Claim
          </button>
        </div>
      </form>

      {/* Claims List */}
      <div className="space-y-3">
        {claims.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No insurance claims submitted yet.
          </div>
        ) : (
          claims.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <ClipboardCheck className="w-4 h-4 text-teal-600" />
                  <h3 className="font-bold text-slate-800">{c.title}</h3>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_COLORS[c.status] || 'bg-slate-100'}`}>
                    {c.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {c.pet_name} • Submitted {c.submitted_date} • Amount: <strong>${Number(c.amount).toFixed(2)}</strong>
                </div>
                {c.documents?.length === 0 && (
                  <div className="mt-2 text-xs text-amber-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Missing supporting documents
                  </div>
                )}
                {c.documents?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {c.documents.map((doc) => (
                      <a key={doc.id} href={doc.file_path} target="_blank" rel="noreferrer" className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-sky-700 hover:underline flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {doc.file_name}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">Update:</label>
                <select
                  value={c.status}
                  onChange={(e) => updateStatus(c.id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
                >
                  {['Submitted', 'Under Review', 'Approved', 'Rejected', 'Completed'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
