import { useEffect, useState } from 'react';
import {
  ClipboardCheck, Plus, FileText, AlertCircle, CheckCircle2,
  ListChecks, Upload, ArrowRight
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { apiFetch } from '../api';

const isNative = Capacitor.isNativePlatform();

const STATUS_COLORS = {
  Submitted: 'bg-paw-blue-100 text-paw-blue-700',
  'Under Review': 'bg-paw-orange-100 text-paw-orange-700',
  Approved: 'bg-paw-mint-100 text-paw-mint-700',
  Rejected: 'bg-rose-100 text-rose-700',
  Completed: 'bg-paw-mint-200 text-paw-mint-700',
};

const STATUS_STEPS = ['Submitted', 'Under Review', 'Approved', 'Completed'];

function parseMissing(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return value ? [value] : [];
  }
}

export default function ClaimsPage({ onGoToBills }) {
  const [claims, setClaims] = useState([]);
  const [checklistDefs, setChecklistDefs] = useState([]);
  const [pets, setPets] = useState([]);
  const [form, setForm] = useState({ pet_id: '', title: '', amount: '', submitted_date: '', notes: '' });
  const [checkedItems, setCheckedItems] = useState([]);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadClaims = () => apiFetch('/claims').then((d) => {
    setClaims(d.claims);
    if (d.claimChecklist) setChecklistDefs(d.claimChecklist);
  }).catch(console.error);

  useEffect(() => {
    loadClaims();
    apiFetch('/pets').then((d) => {
      setPets(d.pets);
      if (d.pets.length > 0) setForm((f) => ({ ...f, pet_id: String(d.pets[0].id) }));
    }).catch(console.error);
  }, []);

  const toggleCheck = (id) => {
    setCheckedItems((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('checklist', JSON.stringify(checkedItems));
      for (const f of files) fd.append('documents', f);
      const result = await apiFetch('/claims', { method: 'POST', body: fd });
      setForm({ pet_id: pets[0]?.id ? String(pets[0].id) : '', title: '', amount: '', submitted_date: '', notes: '' });
      setCheckedItems([]);
      setFiles([]);
      loadClaims();
      setSuccess(
        result.missingDocuments?.length
          ? `Claim #${result.id} submitted. Missing: ${result.missingDocuments.join('; ')}. Check your notifications.`
          : `Claim #${result.id} submitted with all required documents!`
      );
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Insurance Claims</h1>
          <p className="text-sm text-slate-500">
            Submit a claim with the required documents, then track its progress from Submitted to Completed.
          </p>
        </div>
        {onGoToBills && (
          <button
            onClick={onGoToBills}
            className="self-start px-4 py-2 rounded-xl bg-white border border-paw-blue-200 text-paw-blue-700 text-xs font-semibold hover:bg-paw-blue-50 cursor-pointer flex items-center gap-1.5"
          >
            Open Vet Bill Vault <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">{error}</div>}
      {success && <div className="p-3 rounded-xl bg-paw-mint-50 border border-paw-mint-200 text-paw-mint-700 text-xs font-medium">{success}</div>}

      {/* Submit Claim Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs space-y-5">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
          <Plus className="w-4 h-4 text-paw-blue-600" /> Submit New Claim
        </h2>
        <div className="grid sm:grid-cols-4 gap-3">
          <select required value={form.pet_id} onChange={(e) => setForm({ ...form, pet_id: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="">Select Pet *</option>
            {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input required placeholder="Claim Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required type="number" step="0.01" min="0" placeholder="Claim Amount ($) *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required type="date" value={form.submitted_date} onChange={(e) => setForm({ ...form, submitted_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>

        {/* Required Documents Checklist */}
        <div className="p-4 rounded-xl bg-paw-blue-50/60 border border-paw-blue-100">
          <div className="text-xs font-bold text-paw-blue-800 flex items-center gap-2 mb-2.5">
            <ListChecks className="w-4 h-4 text-paw-blue-600" /> Required Document Checklist
            <span className="ml-auto text-[11px] font-semibold text-paw-blue-600">{checkedItems.length}/{checklistDefs.length} ready</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {checklistDefs.map((item) => (
              <label
                key={item.id}
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                  checkedItems.includes(item.id)
                    ? 'bg-paw-mint-50 border-paw-mint-300'
                    : 'bg-white border-paw-blue-100 hover:border-paw-blue-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checkedItems.includes(item.id)}
                  onChange={() => toggleCheck(item.id)}
                  className="mt-0.5 accent-[#2DA97A] cursor-pointer"
                />
                <span>
                  <span className="block text-xs font-semibold text-slate-800">{item.label}</span>
                  <span className="block text-[11px] text-slate-500">{item.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label className="block text-xs text-slate-500 mb-1 flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-paw-blue-600" />
              Attach Vet Bills, Prescriptions, or Receipts (PDF, JPG, PNG — up to 5 files)
            </label>
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFiles(Array.from(e.target.files))}
              className="text-xs text-slate-500"
            />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-paw-blue-600 hover:bg-paw-blue-700 text-white text-sm font-semibold cursor-pointer">
            Submit Claim
          </button>
        </div>
      </form>

      {/* Claims List */}
      <div className="space-y-3">
        <h2 className="font-bold text-slate-800">Claim History & Status</h2>
        {claims.length === 0 ? (
          <div className="bg-white rounded-2xl border border-paw-blue-100 p-8 text-center text-sm text-slate-500">
            No insurance claims submitted yet.
          </div>
        ) : (
          claims.map((c) => {
            const missing = parseMissing(c.missing_documents);
            const checkedCount = (c.checklist || []).filter((i) => i.provided).length;
            const stepIdx = STATUS_STEPS.indexOf(c.status);
            return (
              <div key={c.id} className="bg-white rounded-2xl border border-paw-blue-100 p-5 shadow-xs space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap mb-1">
                      <ClipboardCheck className="w-4 h-4 text-paw-blue-600" />
                      <h3 className="font-bold text-slate-800">{c.title}</h3>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_COLORS[c.status] || 'bg-slate-100'}`}>
                        {c.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.pet_name} · Submitted {c.submitted_date} · Claim amount: <strong>${Number(c.amount).toFixed(2)}</strong>
                    </div>
                    {c.notes && <div className="text-xs text-slate-500 mt-1">Note: {c.notes}</div>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="text-xs text-slate-500">Update status:</label>
                    <select
                      value={c.status}
                      onChange={(e) => updateStatus(c.id, e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
                    >
                      {[...STATUS_STEPS, 'Rejected'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Progress indicator */}
                {stepIdx >= 0 && (
                  <div className="flex items-center gap-1.5">
                    {STATUS_STEPS.map((step, i) => (
                      <div key={step} className="flex-1">
                        <div className={`h-1.5 rounded-full ${i <= stepIdx ? 'bg-paw-mint-400' : 'bg-slate-100'}`} />
                        <div className={`text-[10px] mt-1 ${i <= stepIdx ? 'font-bold text-paw-mint-700' : 'text-slate-400'}`}>{step}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Document checklist status */}
                {c.checklist?.length > 0 && (
                  <div className="text-[11px] text-slate-600 flex flex-wrap gap-2 items-center">
                    <span className="font-semibold">Documents: {checkedCount}/{c.checklist.length}</span>
                    {c.checklist.map((item) => (
                      <span key={item.id} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                        item.provided ? 'bg-paw-mint-50 text-paw-mint-700' : 'bg-paw-orange-50 text-paw-orange-700'
                      }`}>
                        {item.provided ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        {item.label}
                      </span>
                    ))}
                  </div>
                )}

                {missing.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-paw-orange-50 border border-paw-orange-200 text-[11px] text-paw-orange-700 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span><strong>Missing documents:</strong> {missing.join('; ')}</span>
                  </div>
                )}

                {c.documents?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {c.documents.map((doc) => (
                      <a key={doc.id} href={doc.file_path} target={isNative ? undefined : '_blank'} download={isNative ? (doc.file_name || 'document') : undefined} rel="noreferrer" className="text-xs px-2.5 py-1 rounded-lg bg-paw-blue-50 text-paw-blue-700 hover:underline flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {doc.file_name}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
