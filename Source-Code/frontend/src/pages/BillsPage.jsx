import { useEffect, useState } from 'react';
import { Upload, Download, Trash2, FileText } from 'lucide-react';
import { apiFetch } from '../api';

export default function BillsPage() {
  const [bills, setBills] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [pets, setPets] = useState([]);
  const [filterPet, setFilterPet] = useState('');
  const [form, setForm] = useState({ pet_id: '', title: '', treatment: '', clinic_name: '', amount: '', bill_date: '', notes: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const loadBills = () => {
    const q = filterPet ? `?pet_id=${filterPet}` : '';
    apiFetch(`/bills${q}`).then((d) => {
      setBills(d.bills);
      setTotalAmount(d.totalAmount);
    }).catch(console.error);
  };

  useEffect(() => {
    apiFetch('/pets').then((d) => {
      setPets(d.pets);
      if (d.pets.length > 0 && !form.pet_id) setForm((f) => ({ ...f, pet_id: String(d.pets[0].id) }));
    }).catch(console.error);
  }, []);

  useEffect(() => {
    loadBills();
  }, [filterPet]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('file', file);
      await apiFetch('/bills', { method: 'POST', body: fd });
      setForm({ pet_id: pets[0]?.id ? String(pets[0].id) : '', title: '', treatment: '', clinic_name: '', amount: '', bill_date: '', notes: '' });
      setFile(null);
      loadBills();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExport = async () => {
    const blob = await apiFetch('/bills/export');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pawcover-vet-expenses.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id) => {
    await apiFetch(`/bills/${id}`, { method: 'DELETE' });
    loadBills();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Veterinary Bills</h1>
          <p className="text-sm text-slate-500">Upload PDF, JPG, or PNG receipts and track total vet expenses.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
            Total: ${Number(totalAmount).toFixed(2)}
          </div>
          <button onClick={handleExport} className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold flex items-center gap-2 cursor-pointer">
            <Download className="w-4 h-4 text-teal-600" /> Export CSV
          </button>
        </div>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
          <Upload className="w-4 h-4 text-teal-600" /> Upload New Vet Bill
        </h2>
        {error && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        <div className="grid sm:grid-cols-3 gap-3">
          <select required value={form.pet_id} onChange={(e) => setForm({ ...form, pet_id: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="">Select Pet *</option>
            {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input required placeholder="Bill Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required placeholder="Treatment (e.g. X-Ray) *" value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required placeholder="Clinic Name *" value={form.clinic_name} onChange={(e) => setForm({ ...form, clinic_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required type="number" step="0.01" placeholder="Amount ($) *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required type="date" value={form.bill_date} onChange={(e) => setForm({ ...form, bill_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} className="text-xs text-slate-500" />
          <button type="submit" className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer">
            Save Vet Bill
          </button>
        </div>
      </form>

      {/* Filter & List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-800">Expense History</h2>
          <select value={filterPet} onChange={(e) => setFilterPet(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
            <option value="">All Pets</option>
            {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {bills.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No veterinary bills recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {bills.map((b) => (
              <div key={b.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100 gap-2">
                <div>
                  <div className="font-semibold text-sm text-slate-800">{b.title} <span className="text-xs font-normal text-slate-500">({b.treatment})</span></div>
                  <div className="text-xs text-slate-500">{b.pet_name} • {b.clinic_name} • {b.bill_date}</div>
                </div>
                <div className="flex items-center gap-3">
                  {b.file_path && (
                    <a href={b.file_path} target="_blank" rel="noreferrer" className="text-xs text-sky-600 hover:underline flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> {b.file_type || 'File'}
                    </a>
                  )}
                  <span className="font-bold text-sm text-slate-800">${Number(b.amount).toFixed(2)}</span>
                  <button onClick={() => handleDelete(b.id)} className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
