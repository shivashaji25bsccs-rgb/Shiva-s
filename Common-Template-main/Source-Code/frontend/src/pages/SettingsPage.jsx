import { useState } from 'react';
import { Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [prefs, setPrefs] = useState(
    user?.notificationsEnabled || {
      claimUpdates: true,
      missingDocs: true,
      policyRenewals: true,
      waitingPeriods: true
    }
  );
  const [saved, setSaved] = useState(false);

  const toggle = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    const res = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ notificationsEnabled: prefs })
    });
    updateUser(res.user);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const items = [
    { key: 'claimUpdates', label: 'Claim Status Updates', desc: 'Get notified when a claim moves through review or payout.' },
    { key: 'missingDocs', label: 'Missing Document Reminders', desc: 'Reminders to attach itemized vet receipts.' },
    { key: 'policyRenewals', label: 'Policy Renewal Reminders', desc: 'Alerts before your annual policy renewal date.' },
    { key: 'waitingPeriods', label: 'Waiting Period Notifications', desc: 'Alerts when illness or orthopedic waiting periods end.' }
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#0F766E]" /> Settings
        </h1>
        <p className="text-sm text-slate-500">Customize your notification and account preferences.</p>
      </div>

      {saved && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#0F766E] text-sm font-medium">
          Preferences saved.
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        {items.map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 last:border-0 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-800">{item.label}</p>
              <p className="text-xs text-slate-500">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={!!prefs[item.key]}
              onChange={() => toggle(item.key)}
              className="w-4 h-4 accent-[#0F766E]"
            />
          </label>
        ))}

        <button
          onClick={handleSave}
          className="px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium cursor-pointer"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}
