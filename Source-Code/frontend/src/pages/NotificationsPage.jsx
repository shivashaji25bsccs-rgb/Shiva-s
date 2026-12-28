import { useEffect, useState } from 'react';
import { Bell, Check, Trash2, CalendarPlus } from 'lucide-react';
import { apiFetch } from '../api';

export default function NotificationsPage({ onChanged }) {
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState({ title: '', message: '', due_date: '', type: 'appointment' });

  const load = () => apiFetch('/notifications').then((d) => {
    setNotifications(d.notifications);
    if (onChanged) onChanged();
  }).catch(console.error);

  useEffect(() => {
    load();
  }, []);

  const handleAddReminder = async (e) => {
    e.preventDefault();
    await apiFetch('/notifications', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setForm({ title: '', message: '', due_date: '', type: 'appointment' });
    load();
  };

  const markRead = async (id) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  const remove = async (id) => {
    await apiFetch(`/notifications/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Notifications & Reminders</h1>
        <p className="text-sm text-slate-500">Claim updates, policy renewals, missing document alerts, and vet appointments.</p>
      </div>

      <form onSubmit={handleAddReminder} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
          <CalendarPlus className="w-4 h-4 text-paw-blue-600" /> Add Vet Appointment or Renewal Reminder
        </h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input required placeholder="Reminder Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required placeholder="Details *" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-4 py-2 rounded-xl bg-paw-blue-600 text-white text-sm font-semibold cursor-pointer">
            Add Reminder
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {notifications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${n.is_read ? 'bg-white border-slate-200 opacity-75' : 'bg-paw-blue-50/50 border-paw-blue-200'}`}>
              <div className="flex items-start gap-3">
                <Bell className={`w-4 h-4 mt-1 shrink-0 ${n.is_read ? 'text-slate-400' : 'text-paw-blue-600'}`} />
                <div>
                  <div className="font-bold text-sm text-slate-800">{n.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                  {n.due_date && <div className="text-[11px] text-paw-blue-700 font-semibold mt-1">Due: {n.due_date}</div>}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)} title="Mark as read" className="p-1.5 rounded-lg text-paw-blue-600 hover:bg-paw-blue-100 cursor-pointer">
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => remove(n.id)} title="Delete" className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
