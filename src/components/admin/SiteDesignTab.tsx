import React, { useState } from 'react';
import { Lock, Plus, Save, Trash2, Unlock } from 'lucide-react';
import { ADMIN_DESIGN_PIN } from '../../lib/defaults';
import { saveSettingDoc } from '../../lib/firestoreService';
import { SiteConfig } from '../../types';

interface SiteDesignTabProps {
  siteConfig: SiteConfig;
  onUpdated: (config: SiteConfig) => void;
}

export const SiteDesignTab: React.FC<SiteDesignTabProps> = ({ siteConfig, onUpdated }) => {
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [locked, setLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettingDoc('siteConfig', draft as unknown as Record<string, unknown>);
      onUpdated(draft);
      setToast('تم حفظ تصميم الموقع ونشر التعديلات فوراً.');
      setTimeout(() => setToast(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_DESIGN_PIN) {
      setLocked(false);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('رمز القفل غير صحيح.');
    }
  };

  if (locked) {
    return (
      <form
        onSubmit={handleUnlock}
        className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md mx-auto text-center space-y-4"
      >
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-base text-[#0B3F3A]">قسم تصميم الموقع مقفل</h3>
        <p className="text-xs text-slate-500">أدخل رمز التصميم لفتح التعديل</p>
        {pinError && <div className="text-xs text-rose-600 font-bold">{pinError}</div>}
        <input
          type="password"
          dir="ltr"
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          placeholder="••••"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-center tracking-widest"
        />
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
        >
          فتح القفل
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 text-xs">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-4">
        <div>
          <h3 className="font-bold text-base text-[#0B3F3A]">تخصيص هوية وتصميم الموقع</h3>
          <p className="text-slate-500">تعديل الشعار، نصوص الواجهة، الصور، وبيانات التواصل</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocked(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5" /> قفل القسم
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#146C64] text-white font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ التصميم'}</span>
          </button>
        </div>
      </div>

      {/* Identity & Hero */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block font-bold mb-1">اسم الحملة</label>
          <input
            type="text"
            value={draft.brandName}
            onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div>
          <label className="block font-bold mb-1">الوصف المختصر</label>
          <input
            type="text"
            value={draft.brandSub}
            onChange={(e) => setDraft({ ...draft, brandSub: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block font-bold mb-1">رابط الشعار الرسمي</label>
          <input
            type="text"
            dir="ltr"
            value={draft.logoUrl}
            onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
          />
        </div>
        <div>
          <label className="block font-bold mb-1">عنوان الواجهة الرئيسية (Hero)</label>
          <input
            type="text"
            value={draft.heroTitle}
            onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div>
          <label className="block font-bold mb-1">السطر التمهيدي (Badge)</label>
          <input
            type="text"
            value={draft.heroBadge}
            onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block font-bold mb-1">النص التعريفي في الواجهة</label>
          <textarea
            rows={2}
            value={draft.heroSubtitle}
            onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block font-bold mb-1">صورة الواجهة 1</label>
            <input
              type="text"
              dir="ltr"
              value={draft.heroImg1}
              onChange={(e) => setDraft({ ...draft, heroImg1: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-left"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">صورة الواجهة 2</label>
            <input
              type="text"
              dir="ltr"
              value={draft.heroImg2}
              onChange={(e) => setDraft({ ...draft, heroImg2: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-left"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">صورة الواجهة 3</label>
            <input
              type="text"
              dir="ltr"
              value={draft.heroImg3}
              onChange={(e) => setDraft({ ...draft, heroImg3: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-left"
            />
          </div>
        </div>
      </div>

      {/* Contacts & Footer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block font-bold mb-1">رقم التواصل 1</label>
          <input
            type="text"
            dir="ltr"
            value={draft.phone1}
            onChange={(e) => setDraft({ ...draft, phone1: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
          />
        </div>
        <div>
          <label className="block font-bold mb-1">رقم التواصل 2</label>
          <input
            type="text"
            dir="ltr"
            value={draft.phone2}
            onChange={(e) => setDraft({ ...draft, phone2: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
          />
        </div>
        <div>
          <label className="block font-bold mb-1">البريد الإلكتروني</label>
          <input
            type="email"
            dir="ltr"
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block font-bold mb-1">العنوان</label>
          <input
            type="text"
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
      </div>

      {/* Gallery Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-[#0B3F3A]">معرض الوجهات (Latest Trips)</h4>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                latestTrips: [
                  ...draft.latestTrips,
                  {
                    id: `lt-${Date.now()}`,
                    title: 'وجهة جديدة',
                    subtitle: 'وصف مختصر',
                    category: 'مكة والمدينة',
                    imgUrl: draft.heroImg1,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-[#146C64] font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> إضافة بطاقة
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {draft.latestTrips.map((item, idx) => (
            <div key={item.id} className="p-3 rounded-xl bg-[#F6F9F8] border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...draft.latestTrips];
                    next[idx] = { ...item, title: e.target.value };
                    setDraft({ ...draft, latestTrips: next });
                  }}
                  className="font-bold bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 flex-1 ml-2"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      latestTrips: draft.latestTrips.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600 p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={item.subtitle}
                onChange={(e) => {
                  const next = [...draft.latestTrips];
                  next[idx] = { ...item, subtitle: e.target.value };
                  setDraft({ ...draft, latestTrips: next });
                }}
                className="w-full bg-white px-2.5 py-1.5 rounded-lg border border-slate-200"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
};
