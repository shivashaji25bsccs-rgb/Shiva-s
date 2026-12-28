import { useEffect, useState } from 'react';
import { FileText, Upload, Download, Trash2, Eye } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function VetBillsPage() {
  const [bills, setBills] = useState([]);
  const [pets, setPets] = useState([]);
  const [petFilter, setPetFilter] = useState('all');
  const [title, setTitle] = useState('');
  const [petId, setPetId] = useState('');
  const [category, setCategory] = useState('Veterinary Bill');
  const [amount, setAmount] = useState('');
  const [clinic, setClinic] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [file, setFile] = useState(null);

  const load = () => {
    apiFetch('/bills').then(setBills);
    apiFetch('/pets').then((p) => {
      setPets(p);
      if (p.length > 0 && !petId) setPetId(p[0].id);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('petId', petId);
    formData.append('title', title);
    formData.append('category', category);
    formData.append('amount', amount || '0');
    formData.append('clinic', clinic);
    formData.append('date', date);
    if (file) formData.append('file', file);

    await apiFetch('/bills', { method: 'POST', body: formData });
    setTitle('');
    setAmount('');
    setClinic('');
    setFile(null);
    load();
  };

  const handleDelete = async (id) => {
    await apiFetch(`/bills/${id}`, { method: 'DELETE' });
    load();
  };

  const filtered = bills.filter((b) => petFilter === 'all' || b.petId === petFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Veterinary Bills &amp; Medical Documents</h1>
        <p className="text-sm text-slate-500">Store, organize, preview, and download your pet&apos;s medical records.</p>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#0F766E]" /> Upload Document
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document Title *"
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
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
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option>Veterinary Bill</option>
            <option>Prescription</option>
            <option>Medical Report</option>
            <option>Vaccination Record</option>
          </select>
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount ($)"
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            value={clinic}
            onChange={(e) => setClinic(e.target.value)}
            placeholder="Clinic Name"
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs text-slate-500"
          />
          <button
            type="submit"
            disabled={!petId}
            className="px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            Save Document
          </button>
        </div>
      </form>

      {/* Filter & List */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-800">Stored Documents ({filtered.length})</h2>
        <select
          value={petFilter}
          onChange={(e) => setPetFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Pets</option>
          {pets.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((bill) => {
          const pet = pets.find((p) => p.id === bill.petId);
          return (
            <div key={bill.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#0F766E] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">{bill.title}</h3>
                  <p className="text-xs text-slate-500">
                    {pet?.name || 'Pet'} • {bill.category} • {bill.date}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {bill.clinic} {bill.amount > 0 ? `• $${bill.amount.toFixed(2)}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {bill.fileUrl && (
                  <>
                    <a
                      href={bill.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-[#0F766E]"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </a>
                    <a
                      href={bill.fileUrl}
                      download={bill.fileName}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-[#0F766E]"
                      title="Download"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </>
                )}
                <button
                  onClick={() => handleDelete(bill.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
