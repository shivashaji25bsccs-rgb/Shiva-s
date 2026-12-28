import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);

  const load = () => apiFetch('/notifications').then(setItems);

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  const markAll = async () => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
          <p className="text-sm text-slate-500">Claim updates, document reminders, policy renewals, and waiting periods.</p>
        </div>
        <button
          onClick={markAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFDF5] text-[#0F766E] text-xs font-semibold cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" /> Mark all read
        </button>
      </div>

      <div className="space-y-3">
        {items.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
              n.read ? 'bg-white border-slate-100' : 'bg-[#ECFDF5]/60 border-[#A7F3D0]'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-[#0F766E] shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">{n.title}</h3>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            {!n.read && (
              <button
                onClick={() => markRead(n.id)}
                className="text-xs font-semibold text-[#0F766E] hover:underline shrink-0 cursor-pointer"
              >
                Mark read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
