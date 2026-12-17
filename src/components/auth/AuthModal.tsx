import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Phone, ShieldCheck, X } from 'lucide-react';
import { CAMPAIGN_LOGO_URL } from '../../lib/defaults';
import {
  auth,
  requestAppNotificationPermission,
  signInWithGoogleClient,
  updateUserNotificationPref,
  upsertUserProfile,
} from '../../lib/firebase';
import { UserProfile } from '../../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (profile: UserProfile) => void;
  title?: string;
  subtitle?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
  title = 'تسجيل الدخول لحساب العميل',
  subtitle = 'سجّل دخولك عبر حساب جوجل مجاناً لحفظ تسجيلك وحجوزاتك واستلام إشعارات حالة الطلب ورسائل الإدارة.',
}) => {
  const [step, setStep] = useState<'google' | 'setup'>('google');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signedProfile, setSignedProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!open) {
      setStep('google');
      setError('');
      setPhone('');
      setSignedProfile(null);
    }
  }, [open]);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const profile = await signInWithGoogleClient();
      setSignedProfile(profile);
      setPhone(profile.phone || '');

      const needsNotif =
        typeof Notification !== 'undefined' && Notification.permission !== 'granted';
      const needsPhone = !profile.phone;

      if (needsNotif || needsPhone) {
        setStep('setup');
      } else {
        if (!profile.notificationsEnabled) {
          await updateUserNotificationPref(profile.uid, true);
          profile.notificationsEnabled = true;
        }
        onAuthenticated(profile);
        onClose();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.');
      } else {
        setError('تعذر تسجيل الدخول عبر جوجل، يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFinishSetup = async (enableNotifs: boolean) => {
    if (!signedProfile) return;
    setLoading(true);
    try {
      let updated = signedProfile;
      const cleanPhone = phone.trim();
      if (auth.currentUser && cleanPhone && cleanPhone !== signedProfile.phone) {
        updated = await upsertUserProfile(auth.currentUser, 'google', { phone: cleanPhone });
      }
      if (enableNotifs) {
        const perm = await requestAppNotificationPermission();
        const granted = perm === 'granted';
        await updateUserNotificationPref(updated.uid, granted);
        updated = { ...updated, notificationsEnabled: granted };
      }
      onAuthenticated(updated);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="animate-modal bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#F6F9F8]">
          <div className="flex items-center gap-3">
            <img
              src={CAMPAIGN_LOGO_URL}
              alt="شعار حملة سفراء العليوات بالقطيف"
              className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white"
            />
            <div>
              <h3 className="font-bold text-base text-[#112A28]">{title}</h3>
              <p className="text-xs text-slate-500">حملة سفراء العليوات بالقطيف</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
              {error}
            </div>
          )}

          {step === 'google' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                </span>
                <span>{loading ? 'جاري تسجيل الدخول...' : 'الدخول السريع عبر حساب جوجل'}</span>
              </button>

              <div className="pt-1 flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#146C64]" />
                <span>دخول مجاني وآمن لمتابعة حالة الطلبات والإشعارات</span>
              </div>
            </div>
          )}

          {step === 'setup' && signedProfile && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#146C64] flex items-center justify-center mx-auto mb-2">
                  <Bell className="w-6 h-6" />
                </div>
                <div className="inline-flex items-center gap-1.5 text-emerald-700 text-xs font-bold mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  مرحباً {signedProfile.displayName} — تم حفظ حسابك بنجاح
                </div>
                <h4 className="font-bold text-base text-[#112A28]">
                  أضف رقم جوالك وفعّل إشعارات الطلب
                </h4>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  رقم الجوال للتواصل (اختياري)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05xxxxxxxx"
                    className="w-full pr-10 pl-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-left focus:outline-none focus:border-[#146C64]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleFinishSetup(true)}
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#146C64] text-white text-sm font-bold hover:bg-[#0F524C] transition-colors cursor-pointer"
                >
                  {loading ? 'جاري الحفظ...' : 'حفظ وتفعيل الإشعارات الفورية'}
                </button>
                <button
                  type="button"
                  onClick={() => handleFinishSetup(false)}
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl text-slate-500 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  متابعة بدون تفعيل الإشعارات الآن
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
