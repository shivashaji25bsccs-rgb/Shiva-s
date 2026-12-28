import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X, HeartPulse } from 'lucide-react';
import { apiFetch } from '../api';
import { DogIllustration, CatIllustration } from '../components/PetIllustrations';

const emptyForm = { name: '', species: 'Dog', breed: '', age: '', gender: 'Male', medical_history: '' };

export default function PetsPage() {
  const [pets, setPets] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingPet, setEditingPet] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [selectedPet, setSelectedPet] = useState(null);
  const [error, setError] = useState('');

  const loadPets = () => apiFetch('/pets').then((d) => setPets(d.pets)).catch(console.error);

  useEffect(() => {
    loadPets();
  }, []);

  const openAdd = () => {
    setEditingPet(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setError('');
    setShowModal(true);
  };

  const openEdit = (pet) => {
    setEditingPet(pet);
    setForm({
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      age: pet.age,
      gender: pet.gender,
      medical_history: pet.medical_history || '',
    });
    setPhotoFile(null);
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photoFile) fd.append('photo', photoFile);

      if (editingPet) {
        await apiFetch(`/pets/${editingPet.id}`, { method: 'PUT', body: fd });
      } else {
        await apiFetch('/pets', { method: 'POST', body: fd });
      }
      setShowModal(false);
      loadPets();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this pet profile?')) return;
    await apiFetch(`/pets/${id}`, { method: 'DELETE' });
    if (selectedPet?.id === id) setSelectedPet(null);
    loadPets();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Pets</h1>
          <p className="text-sm text-slate-500">Manage profiles and medical history for your dogs and cats.</p>
        </div>
        <button
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl bg-paw-blue-600 hover:bg-paw-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer transition"
        >
          <Plus className="w-4 h-4" /> Add Pet
        </button>
      </div>

      {pets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <div className="flex justify-center gap-4 mb-4">
            <DogIllustration className="w-20 h-20" />
            <CatIllustration className="w-20 h-20" />
          </div>
          <h3 className="font-bold text-slate-800 mb-1">No pets added yet</h3>
          <p className="text-sm text-slate-500 mb-4">Add your dog or cat to get personalized insurance guidance.</p>
          <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-paw-blue-600 text-white text-sm font-semibold cursor-pointer">
            Add Your First Pet
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pets.map((pet) => (
            <div
              key={pet.id}
              onClick={() => setSelectedPet(pet)}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-4 mb-4">
                  {pet.photo_url ? (
                    <img src={pet.photo_url} alt={pet.name} className="w-16 h-16 rounded-2xl object-cover border border-paw-blue-100" />
                  ) : pet.species === 'Dog' ? (
                    <DogIllustration className="w-16 h-16" />
                  ) : (
                    <CatIllustration className="w-16 h-16" />
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{pet.name}</h3>
                    <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-paw-blue-50 text-paw-blue-700">
                      {pet.species} • {pet.gender}
                    </span>
                  </div>
                </div>
                <div className="text-sm text-slate-600 space-y-1">
                  <div><span className="font-medium text-slate-700">Breed:</span> {pet.breed}</div>
                  <div><span className="font-medium text-slate-700">Age:</span> {pet.age} yrs</div>
                  {pet.medical_history && (
                    <div className="text-xs text-slate-500 mt-2 line-clamp-2 flex items-start gap-1.5">
                      <HeartPulse className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{pet.medical_history}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => openEdit(pet)} className="p-2 rounded-lg text-slate-500 hover:bg-paw-blue-50 hover:text-paw-blue-600 cursor-pointer">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(pet.id)} className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Individual Pet Profile Modal */}
      {selectedPet && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50" onClick={() => setSelectedPet(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-800">{selectedPet.name}'s Profile</h3>
              <button onClick={() => setSelectedPet(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-slate-700">
              <p><strong>Species:</strong> {selectedPet.species}</p>
              <p><strong>Breed:</strong> {selectedPet.breed}</p>
              <p><strong>Age:</strong> {selectedPet.age} years</p>
              <p><strong>Gender:</strong> {selectedPet.gender}</p>
              <p><strong>Medical History:</strong> {selectedPet.medical_history || 'None recorded'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">{editingPet ? 'Edit Pet' : 'Add New Pet'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <div className="mb-3 p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Pet Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Species *</label>
                  <select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                    <option value="Dog">Dog</option>
                    <option value="Cat">Cat</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Breed *</label>
                  <input required value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Age (yrs) *</label>
                  <input required type="number" step="0.5" min="0" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Gender *</label>
                  <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Medical History</label>
                <textarea rows="2" value={form.medical_history} onChange={(e) => setForm({ ...form, medical_history: e.target.value })} placeholder="Allergies, past surgeries, chronic conditions..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Pet Photo (JPG/PNG)</label>
                <input type="file" accept=".jpg,.jpeg,.png" onChange={(e) => setPhotoFile(e.target.files[0])} className="w-full text-xs text-slate-500" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-paw-blue-600 text-white text-sm font-semibold cursor-pointer">Save Pet</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
