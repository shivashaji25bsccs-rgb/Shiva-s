import { useEffect, useState } from 'react';
import { ClipboardCheck, PlusCircle } from 'lucide-react';
import { apiFetch } from '../api/client';

const STEPS = [
  'Submitted',
  'Under Review',
  'Additional Documents Required',
  'Approved',
  'Paid'
];

export default function ClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [pets, setPets] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [petId, setPetId] = useState('');
  const [policyId, setPolicyId] = useState('');
  const [treatmentTitle, setTreatmentTitle] = useState('');
  const [treatmentDetails, setTreatmentDetails] = useState('');
  const [claimAmount, setClaimAmount] = useState('');
  const [file, setFile] = useState(null);

  const load = () => {
    apiFetch('/claims').then(setClaims);
    apiFetch('/pets').then((p) => {
      setPets(p);
      if (p.length > 0 && !petId) setPetId(p[0].id);
    });
    apiFetch('/policies').then((pol) => {
      setPolicies(pol);
      if (pol.length > 0 && !policyId) setPolicyId(pol[0].id);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('petId', petId);
    formData.append('policyId', policyId);
    formData.append('treatmentTitle', treatmentTitle);
    formData.append('treatmentDetails', treatmentDetails);
    formData.append('claimAmount', claimAmount);
    if (file) formData.append('file', file);

    await apiFetch('/claims', { method: 'POST', body: formData });
    setTreatmentTitle('');
    setTreatmentDetails('');
    setClaimAmount('');
    setFile(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My Insurance Claims</h1>
        <p className="text-sm text-slate-500">Submit new claims and track their progress from submission to settlement.</p>
      </div>

      {/* Submit Claim Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-[#F97316]" /> Submit New Claim
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={petId}
            onChange={(e) => setPetId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            {pets.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            value={policyId}
            onChange={(e) => setPolicyId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            {policies.map((pol) => (
              <option key={pol.id} value={pol.id}>{pol.planName}</option>
            ))}
          </select>
          <input
            required
            value={treatmentTitle}
            onChange={(e) => setTreatmentTitle(e.target.value)}
            placeholder="Treatment Title *"
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            required
            type="number"
            step="0.01"
            value={claimAmount}
            onChange={(e) => setClaimAmount(e.target.value)}
            placeholder="Claim Amount ($) *"
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={treatmentDetails}
          onChange={(e) => setTreatmentDetails(e.target.value)}
          placeholder="Treatment details, diagnosis, and vet clinic notes..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs text-slate-500"
          />
          <button
            type="submit"
            disabled={!petId || !policyId}
            className="px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            Submit Claim
          </button>
        </div>
      </form>

      {/* Claims List with Visual Progress Tracker */}
      <div className="space-y-4">
        {claims.map((claim) => {
          const pet = pets.find((p) => p.id === claim.petId);
          const currentIdx = STEPS.indexOf(claim.status);
          return (
            <div key={claim.id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">{claim.treatmentTitle}</h3>
                    <p className="text-xs text-slate-500">
                      Pet: {pet?.name || 'Pet'} • Submitted: {claim.submittedDate} • Amount: <strong>${claim.claimAmount.toFixed(2)}</strong>
                    </p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  claim.status === 'Rejected'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-[#ECFDF5] text-[#0F766E]'
                }`}>
                  {claim.status}
                </span>
              </div>

              {claim.treatmentDetails && (
                <p className="text-xs text-slate-600">{claim.treatmentDetails}</p>
              )}

              {/* Visual Progress Tracker */}
              {claim.status !== 'Rejected' && (
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {STEPS.map((step, idx) => {
                    const active = idx <= currentIdx;
                    return (
                      <div key={step} className="text-center">
                        <div className={`h-2 rounded-full mb-1.5 ${active ? 'bg-[#0F766E]' : 'bg-slate-200'}`} />
                        <span className={`text-[10px] font-medium ${active ? 'text-[#0F766E]' : 'text-slate-400'}`}>
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
