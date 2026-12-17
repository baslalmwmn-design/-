import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Bus,
  CheckCircle2,
  Clock,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Save,
  XCircle,
} from 'lucide-react';
import { formatDateTimeAr, formatNumber } from '../../lib/exporters';
import {
  requestAppNotificationPermission,
  signOutClient,
  triggerBrowserNotification,
  updateUserNotificationPref,
  upsertUserProfile,
} from '../../lib/firebase';
import { auth } from '../../lib/firebase';
import {
  cancelClientBooking,
  markBroadcastAsRead,
  markNotificationAsRead,
} from '../../lib/firestoreService';
import { Booking, NotificationMessage, UserProfile } from '../../types';

interface ClientPortalViewProps {
  profile: UserProfile;
  onProfileUpdated: (profile: UserProfile) => void;
  bookings: Booking[];
  notifications: NotificationMessage[];
  onOpenTrips: () => void;
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  profile,
  onProfileUpdated,
  bookings,
  notifications,
  onOpenTrips,
}) => {
  const [phoneInput, setPhoneInput] = useState(profile.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const isUnread = (n: NotificationMessage) => {
    if (n.userId === 'all') {
      return !(profile.readBroadcastIds || []).includes(n.id);
    }
    return !n.read;
  };

  const unreadCount = notifications.filter(isUnread).length;

  const handleEnableNotifications = async () => {
    const perm = await requestAppNotificationPermission();
    setNotifPerm(perm);
    const enabled = perm === 'granted';
    await updateUserNotificationPref(profile.uid, enabled);
    onProfileUpdated({ ...profile, notificationsEnabled: enabled });
    if (enabled) {
      triggerBrowserNotification(
        'تم تفعيل إشعارات حملة سفراء العليوات بالقطيف',
        'ستصلك تنبيهات حالة طلبك ورسائل الإدارة مباشرة.'
      );
      setFeedback('تم تفعيل الإشعارات بنجاح.');
    } else {
      setFeedback('لم يتم منح صلاحية الإشعارات من المتصفح، ستظهر الرسائل داخل هذه الصفحة.');
    }
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSavingPhone(true);
    setFeedback('');
    try {
      const updated = await upsertUserProfile(auth.currentUser, profile.authMethod, {
        phone: phoneInput.trim(),
      });
      onProfileUpdated(updated);
      setFeedback('تم حفظ رقم الجوال في ملفك الشخصي.');
    } finally {
      setSavingPhone(false);
    }
  };

  const handleMarkRead = async (n: NotificationMessage) => {
    if (!isUnread(n)) return;
    if (n.userId === 'all') {
      await markBroadcastAsRead(profile.uid, n.id, profile.readBroadcastIds || []);
      onProfileUpdated({
        ...profile,
        readBroadcastIds: [...(profile.readBroadcastIds || []), n.id].slice(-100),
      });
    } else {
      await markNotificationAsRead(n.id);
    }
  };

  const handleCancelPending = async (bookingId: string) => {
    await cancelClientBooking(bookingId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Profile & Notification Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[#146C64]">
            بوابة العميل — {profile.authMethod === 'google' ? 'مسجل عبر جوجل' : 'مسجل برقم الجوال'}
          </div>
          <h1 className="text-2xl font-extrabold text-[#0B3F3A]">{profile.displayName}</h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
            {profile.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span dir="ltr">{profile.email}</span>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span dir="ltr">{profile.phone || 'لم يُضف رقم جوال بعد'}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSavePhone} className="flex items-center gap-2">
            <input
              type="tel"
              dir="ltr"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="05xxxxxxxx"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-left w-36 focus:outline-none focus:border-[#146C64]"
            />
            <button
              type="submit"
              disabled={savingPhone}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-[#F6F9F8] hover:bg-slate-100 text-xs font-bold text-[#112A28] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ الجوال</span>
            </button>
          </form>

          <button
            type="button"
            onClick={handleEnableNotifications}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              notifPerm === 'granted' && profile.notificationsEnabled
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-[#146C64] text-white hover:bg-[#0F524C]'
            }`}
          >
            <BellRing className="w-4 h-4" />
            <span>
              {notifPerm === 'granted' && profile.notificationsEnabled
                ? 'الإشعارات مفعّلة'
                : 'تفعيل الإشعارات'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => signOutClient()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {feedback}
        </div>
      )}

      {/* Notification Activation Prompt if not yet granted */}
      {notifPerm !== 'granted' && (
        <div className="p-5 rounded-2xl bg-[#0B3F3A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-[#E8C87A]" />
            </div>
            <div>
              <div className="font-bold text-sm">اطلب إشعارات حالة طلبك ورسائل الإدارة</div>
              <div className="text-xs text-emerald-100/85 mt-0.5">
                فعّل الإشعارات الفورية ليصلك تنبيه فور اعتماد الحجز أو إرسال تعليمات التجمع والباص.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="px-5 py-2.5 rounded-xl bg-[#C89D46] hover:bg-[#B88D38] text-[#092C29] text-xs font-extrabold shrink-0 cursor-pointer"
          >
            السماح بالإشعارات الآن
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Right Column (7 cols): Bookings */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg text-[#0B3F3A]">
              طلباتي وحجوزاتي ({bookings.length})
            </h2>
            <button
              type="button"
              onClick={onOpenTrips}
              className="text-xs font-bold text-[#146C64] hover:underline cursor-pointer"
            >
              + حجز رحلة جديدة
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">لا توجد حجوزات مسجلة في حسابك حتى الآن.</p>
              <button
                type="button"
                onClick={onOpenTrips}
                className="px-5 py-2.5 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
              >
                تصفح الرحلات المتاحة
              </button>
            </div>
          ) : (
            bookings.map((bk) => {
              const statusLabel =
                bk.status === 'approved' || bk.approved
                  ? 'معتمد'
                  : bk.status === 'cancelled'
                  ? 'ملغي'
                  : 'بانتظار الاعتماد';
              const statusStyle =
                bk.status === 'approved' || bk.approved
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : bk.status === 'cancelled'
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';

              return (
                <div
                  key={bk.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        رقم الطلب: {bk.id} · {formatDateTimeAr(bk.createdAt)}
                      </div>
                      <h3 className="font-bold text-base text-[#112A28] mt-0.5">
                        {bk.tripTitle}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg border text-xs font-bold shrink-0 ${statusStyle}`}
                    >
                      {bk.approved || bk.status === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : bk.status === 'cancelled' ? (
                        <XCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {statusLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-[#F6F9F8] text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">عدد الزوار</span>
                      <span className="font-bold tabular-nums">{bk.visitors.length} زائر</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">الإجمالي</span>
                      <span className="font-bold text-[#0B3F3A] tabular-nums">
                        {formatNumber(bk.total)} ر.س
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">الباص المخصص</span>
                      <span className="font-bold flex items-center gap-1">
                        <Bus className="w-3.5 h-3.5 text-[#146C64]" />
                        {bk.busNumber ? `باص ${bk.busNumber}` : 'قيد التخصيص'}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">الزوار: </span>
                    {bk.visitors.map((v) => v.name).join('، ')}
                  </div>

                  {bk.adminNotes && (
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-amber-900">
                      <strong>ملاحظة الإدارة:</strong> {bk.adminNotes}
                    </div>
                  )}

                  {bk.status === 'pending' && !bk.approved && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCancelPending(bk.id)}
                        className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        إلغاء الطلب
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Left Column (5 cols): Notifications & Admin Messages */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg text-[#0B3F3A] flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#146C64]" />
              <span>الإشعارات ورسائل الإدارة</span>
            </h2>
            {unreadCount > 0 && (
              <span className="text-xs font-bold text-rose-600 tabular-nums">
                {unreadCount} غير مقروء
              </span>
            )}
          </div>

          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                لا توجد رسائل أو إشعارات واردة حالياً.
              </div>
            ) : (
              notifications.map((n) => {
                const unread = isUnread(n);
                return (
                  <div
                    key={n.id}
                    onClick={() => handleMarkRead(n)}
                    className={`p-4 rounded-2xl border transition-colors cursor-pointer ${
                      unread
                        ? 'bg-emerald-50/60 border-[#146C64]/40'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="font-bold text-sm text-[#112A28] flex items-center gap-2">
                        {unread && <span className="w-2 h-2 rounded-full bg-[#146C64] shrink-0" />}
                        <span>{n.title}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {n.type === 'broadcast'
                          ? 'تعميم عام'
                          : n.type === 'status'
                          ? 'تحديث طلب'
                          : 'رسالة مباشرة'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {n.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{n.senderName}</span>
                      <span>{formatDateTimeAr(n.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
