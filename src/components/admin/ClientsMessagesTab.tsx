import React, { useMemo, useState } from 'react';
import { Bell, BellOff, Mail, Megaphone, Phone, Search, Send, Users } from 'lucide-react';
import { formatDateTimeAr } from '../../lib/exporters';
import { sendClientNotification } from '../../lib/firestoreService';
import { NotificationMessage, UserProfile } from '../../types';

interface ClientsMessagesTabProps {
  clients: UserProfile[];
  notifications: NotificationMessage[];
  onRefresh: () => Promise<void>;
}

export const ClientsMessagesTab: React.FC<ClientsMessagesTabProps> = ({
  clients,
  notifications,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [targetUserId, setTargetUserId] = useState('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [clients, search]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    setFeedback('');
    try {
      await sendClientNotification({
        userId: targetUserId,
        type: targetUserId === 'all' ? 'broadcast' : 'message',
        title: title.trim(),
        message: message.trim(),
      });
      setTitle('');
      setMessage('');
      await onRefresh();
      setFeedback(
        targetUserId === 'all'
          ? 'تم إرسال التعميم لجميع العملاء المسجلين.'
          : 'تم إرسال الرسالة والإشعار للعميل المحدد.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Compose Notification / Message */}
      <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleSendMessage}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#146C64]/10 text-[#146C64] flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#0B3F3A]">إرسال رسالة أو إشعار للعملاء</h3>
              <p className="text-xs text-slate-500">تصل فوراً للعميل في حسابه وكإشعار على جهازه</p>
            </div>
          </div>

          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              {feedback}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المستلم</label>
            <select
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">جميع العملاء المسجلين (إعلان عام)</option>
              {clients.map((c) => (
                <option key={c.uid} value={c.uid}>
                  {c.displayName} — {c.phone || c.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الإشعار</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تنبيه هام بموعد انطلاق الرحلة"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">نص الرسالة</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب رسالتك للعميل هنا..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full py-3 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'جاري الإرسال...' : 'إرسال الإشعار الآن'}</span>
          </button>
        </form>

        {/* Sent Notifications Log */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h4 className="font-bold text-sm text-[#0B3F3A]">سجل الرسائل والإشعارات المرسلة ({notifications.length})</h4>
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {notifications.slice(0, 25).map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-[#F6F9F8] border border-slate-200/70 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#112A28]">{n.title}</span>
                  <span className="text-[10px] text-slate-500">
                    {n.userId === 'all' ? 'تعميم للجميع' : 'رسالة خاصة'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{n.message}</p>
                <div className="text-[10px] text-slate-400">{formatDateTimeAr(n.createdAt)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Registered Clients Directory */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#146C64]" />
            <h3 className="font-bold text-base text-[#0B3F3A]">
              العملاء المسجلون ({clients.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الجوال..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-2">العميل</th>
                <th className="py-2.5 px-2">طريقة الدخول</th>
                <th className="py-2.5 px-2">التواصل</th>
                <th className="py-2.5 px-2">الإشعارات</th>
                <th className="py-2.5 px-2">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients.map((c) => (
                <tr key={c.uid} className="hover:bg-[#F6F9F8]">
                  <td className="py-3 px-2">
                    <div className="font-bold text-[#112A28]">{c.displayName}</div>
                    <div className="text-[10px] text-slate-400">{formatDateTimeAr(c.createdAt)}</div>
                  </td>
                  <td className="py-3 px-2">
                    {c.authMethod === 'google' ? 'جوجل' : 'رقم الجوال'}
                  </td>
                  <td className="py-3 px-2 space-y-0.5">
                    {c.phone && (
                      <div className="flex items-center gap-1" dir="ltr">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{c.phone}</span>
                      </div>
                    )}
                    {c.email && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-500" dir="ltr">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>{c.email}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-2">
                    {c.notificationsEnabled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <Bell className="w-3.5 h-3.5" /> مفعّل
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <BellOff className="w-3.5 h-3.5" /> غير مفعّل
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2">
                    <button
                      type="button"
                      onClick={() => setTargetUserId(c.uid)}
                      className="px-2.5 py-1 rounded-lg bg-[#146C64]/10 text-[#0F524C] font-bold hover:bg-[#146C64]/20 cursor-pointer"
                    >
                      مراسلة
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredClients.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">لا يوجد عملاء مسجلون بعد.</div>
          )}
        </div>
      </div>
    </div>
  );
};
