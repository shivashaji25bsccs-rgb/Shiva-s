import { useEffect, useState } from 'react';
import { PawPrint, Plus, Edit2, Trash2, Syringe, X } from 'lucide-react';
import { apiFetch } from '../api/client';

const EMPTY_PET = {
  name: '',
  species: 'dog',
  breed: '',
  age: 1,
  gender: 'Male',
  photoUrl: '',
  medicalHistory: '',
  vaccinations: []
};

export default function PetsPage() {
  const [pets, setPets] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PET);
  const [vaxInput, setVaxInput] = useState('');

  const loadPets = () => apiFetch('/pets').then(setPets);

  useEffect(() => {
    loadPets();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_PET);
    setShowModal(true);
  };

  const openEdit = (pet) => {
    setEditingId(pet.id);
    setForm(pet);
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/pets/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
    } else {
      await apiFetch('/pets', { method: 'POST', body: JSON.stringify(form) });
    }
    setShowModal(false);
    loadPets();
  };

  const handleDelete = async (id) => {
    await apiFetch(`/pets/${id}`, { method: 'DELETE' });
    loadPets();
  };

  const addVaccination = () => {
    if (!vaxInput.trim()) return;
    setForm((prev) => ({
      ...prev,
      vaccinations: [
        ...(prev.vaccinations || []),
        { name: vaxInput.trim(), date: new Date().toISOString().split('T')[0], nextDue: '' }
      ]
    }));
    setVaxInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Pets</h1>
          <p className="text-sm text-slate-500">Manage your dogs and cats, medical history, and vaccination records.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Pet
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {pets.map((pet) => (
          <div key={pet.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <div className="h-44 bg-[#ECFDF5] relative flex items-center justify-center">
              {pet.photoUrl ? (
                <img src={pet.photoUrl} alt={pet.name} className="w-full h-full object-cover" />
              ) : (
                <PawPrint className="w-16 h-16 text-[#0F766E]/40" />
              )}
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/90 text-[#0F766E] capitalize">
                {pet.species}
              </span>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{pet.name}</h3>
                  <p className="text-xs text-slate-500">{pet.breed} • {pet.age} yrs • {pet.gender}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(pet)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(pet.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 mb-3 line-clamp-2">
                {pet.medicalHistory || 'No medical history recorded.'}
              </p>

              <div className="mt-auto pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 flex items-center gap-1 mb-1.5">
                  <Syringe className="w-3.5 h-3.5 text-[#F97316]" /> Vaccinations ({pet.vaccinations?.length || 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(pet.vaccinations || []).map((v, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#0F766E] text-[11px] font-medium">
                      {v.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">{editingId ? 'Edit Pet' : 'Add New Pet'}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Pet Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Species *</label>
                  <select
                    value={form.species}
                    onChange={(e) => setForm({ ...form, species: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="dog">Dog</option>
                    <option value="cat">Cat</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Age (yrs)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option>Male</option>
                    <option>Female</option>
                  </select>
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Breed *</label>
                  <input
                    required
                    value={form.breed}
                    onChange={(e) => setForm({ ...form, breed: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Photo URL (optional)</label>
                <input
                  value={form.photoUrl}
                  onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Medical History</label>
                <textarea
                  rows={2}
                  value={form.medicalHistory}
                  onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Add Vaccination</label>
                <div className="flex gap-2">
                  <input
                    value={vaxInput}
                    onChange={(e) => setVaxInput(e.target.value)}
                    placeholder="e.g. Rabies"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="button"
                    onClick={addVaccination}
                    className="px-3 py-2 rounded-xl bg-[#ECFDF5] text-[#0F766E] text-xs font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F766E] text-white text-sm font-medium cursor-pointer"
                >
                  Save Pet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
