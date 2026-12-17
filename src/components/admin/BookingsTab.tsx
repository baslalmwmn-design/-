import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  Bus,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileText,
  Plus,
  Printer,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CAMPAIGN_LOGO_URL } from '../../lib/defaults';
import { exportElementAsPdf, exportElementAsPng, formatDateTimeAr, formatNumber } from '../../lib/exporters';
import {
  createBookingRecord,
  deleteBookingById,
  sendClientNotification,
  updateBookingFields,
} from '../../lib/firestoreService';
import { Booking, Program, UserProfile, Visitor } from '../../types';

interface BookingsTabProps {
  bookings: Booking[];
  programs: Program[];
  clients: UserProfile[];
  onRefresh: () => Promise<void>;
  onOpenInvoice: (booking: Booking) => void;
}

export const BookingsTab: React.FC<BookingsTabProps> = ({
  bookings,
  programs,
  clients,
  onRefresh,
  onOpenInvoice,
}) => {
  const [search, setSearch] = useState('');
  const [tripFilter, setTripFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending' | 'cancelled'>('all');
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');

  // Modals
  const [msgModalBooking, setMsgModalBooking] = useState<Booking | null>(null);
  const [msgTitle, setMsgTitle] = useState('تحديث بخصوص حجزكم');
  const [msgBody, setMsgBody] = useState('');

  const [editModalBooking, setEditModalBooking] = useState<Booking | null>(null);
  const [editPhone, setEditPhone] = useState('');
  const [editTotal, setEditTotal] = useState(0);
  const [editNotes, setEditNotes] = useState('');
  const [editVisitors, setEditVisitors] = useState<Visitor[]>([]);

  const [roomModalBooking, setRoomModalBooking] = useState<Booking | null>(null);
  const [roomInputs, setRoomInputs] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualProgramId, setManualProgramId] = useState(programs[0]?.id || '');
  const [manualClientUid, setManualClientUid] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualIdNum, setManualIdNum] = useState('');
  const [manualTotal, setManualTotal] = useState(0);
  const [manualApproved, setManualApproved] = useState(true);

  const reportRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (tripFilter !== 'all' && b.tripKey !== tripFilter) return false;
      if (statusFilter === 'approved' && !b.approved) return false;
      if (statusFilter === 'pending' && (b.approved || b.status === 'cancelled')) return false;
      if (statusFilter === 'cancelled' && b.status !== 'cancelled') return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.tripTitle.toLowerCase().includes(q) ||
        b.visitors.some((v) => v.name.toLowerCase().includes(q) || v.idNum.toLowerCase().includes(q))
      );
    });
  }, [bookings, search, tripFilter, statusFilter]);

  const kpis = useMemo(() => {
    const totalVisitors = bookings.reduce((s, b) => s + (b.visitors?.length || 0), 0);
    const approvedCount = bookings.filter((b) => b.approved).length;
    const pendingCount = bookings.filter((b) => !b.approved && b.status !== 'cancelled').length;
    return {
      total: bookings.length,
      approved: approvedCount,
      pending: pendingCount,
      visitors: totalVisitors,
    };
  }, [bookings]);

  const showToast = (txt: string) => {
    setToast(txt);
    setTimeout(() => setToast(''), 3500);
  };

  const handleToggleApprove = async (booking: Booking) => {
    setBusyId(booking.id);
    const nextApproved = !booking.approved;
    try {
      await updateBookingFields(booking.id, {
        approved: nextApproved,
        status: nextApproved ? 'approved' : 'pending',
      });
      await sendClientNotification({
        userId: booking.userId,
        type: 'status',
        bookingId: booking.id,
        title: nextApproved
          ? `تم اعتماد حجزكم — ${booking.tripTitle}`
          : `تحديث حالة الحجز — ${booking.tripTitle}`,
        message: nextApproved
          ? `تم اعتماد طلبكم رقم (${booking.id}) لدى حملة سفراء العليوات بالقطيف بنجاح.${
              booking.busNumber ? ` رقم الباص المخصص: ${booking.busNumber}.` : ''
            }`
          : `تمت إعادة الطلب رقم (${booking.id}) إلى حالة قيد المراجعة.`,
      });
      await onRefresh();
      showToast(nextApproved ? 'تم اعتماد الحجز وإرسال إشعار للعميل.' : 'تم إلغاء الاعتماد وإخطار العميل.');
    } finally {
      setBusyId('');
    }
  };

  const handleBusChange = async (booking: Booking, busNumber: string) => {
    setBusyId(booking.id);
    try {
      await updateBookingFields(booking.id, { busNumber });
      await onRefresh();
      showToast(busNumber ? `تم تعيين باص ${busNumber}` : 'تم إلغاء تخصيص الباص');
    } finally {
      setBusyId('');
    }
  };

  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgModalBooking || !msgBody.trim()) return;
    setBusyId(msgModalBooking.id);
    try {
      await sendClientNotification({
        userId: msgModalBooking.userId,
        type: 'message',
        bookingId: msgModalBooking.id,
        title: msgTitle.trim() || 'رسالة من إدارة الحملة',
        message: msgBody.trim(),
      });
      setMsgModalBooking(null);
      setMsgBody('');
      showToast('تم إرسال الرسالة والإشعار للعميل.');
    } finally {
      setBusyId('');
    }
  };

  const openEditModal = (b: Booking) => {
    setEditModalBooking(b);
    setEditPhone(b.phone);
    setEditTotal(b.total);
    setEditNotes(b.adminNotes || '');
    setEditVisitors(b.visitors.map((v) => ({ ...v })));
  };

  const saveBookingEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalBooking) return;
    setBusyId(editModalBooking.id);
    try {
      await updateBookingFields(editModalBooking.id, {
        phone: editPhone,
        total: Number(editTotal || 0),
        adminNotes: editNotes,
        visitors: editVisitors,
      });
      setEditModalBooking(null);
      await onRefresh();
      showToast('تم حفظ تعديلات الحجز.');
    } finally {
      setBusyId('');
    }
  };

  const openRoomModal = (b: Booking) => {
    setRoomModalBooking(b);
    setRoomInputs({ ...(b.roomNos || {}) });
  };

  const saveRoomNumbers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomModalBooking) return;
    setBusyId(roomModalBooking.id);
    try {
      await updateBookingFields(roomModalBooking.id, { roomNos: roomInputs });
      setRoomModalBooking(null);
      await onRefresh();
      showToast('تم حفظ أرقام الغرف.');
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteBookingById(deleteTarget.id);
      setDeleteTarget(null);
      await onRefresh();
      showToast('تم حذف الحجز نهائياً.');
    } finally {
      setBusyId('');
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const prog = programs.find((p) => p.id === manualProgramId) || programs[0];
    const selectedClient = clients.find((c) => c.uid === manualClientUid);
    const uid = selectedClient?.uid || `walkin_${manualPhone.replace(/\D/g, '') || Date.now()}`;
    setBusyId('manual');
    try {
      await createBookingRecord({
        userId: uid,
        bookingCategory: 'trip',
        tripKey: prog?.key || '',
        tripTitle: prog?.title || 'حجز يدوي',
        hotelTitle: prog?.hotel || '',
        goDate: prog?.goHijri || prog?.goGreg || '',
        retDate: prog?.retHijri || prog?.retGreg || '',
        phone: manualPhone.trim(),
        transportOnly: false,
        extraSeats: 0,
        extraMeals: 0,
        rooms: { '2': 1 },
        visitors: [
          {
            name: manualName.trim() || selectedClient?.displayName || 'زائر',
            idNum: manualIdNum.trim() || '1000000000',
            dob: '',
            nationality: 'سعودي',
            busSeat: '',
            meal: '',
            gender: 'm',
          },
        ],
        total: Number(manualTotal || 0),
        approved: manualApproved,
        status: manualApproved ? 'approved' : 'pending',
        busNumber: '',
        roomNos: {},
        mealAdj: {},
        adminNotes: 'تمت الإضافة يدوياً من لوحة الإدارة',
      });
      setManualOpen(false);
      setManualName('');
      setManualPhone('');
      setManualIdNum('');
      setManualTotal(0);
      await onRefresh();
      showToast('تمت إضافة الحجز اليدوي بنجاح.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {toast}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">إجمالي الحجوزات</div>
          <div className="text-2xl font-extrabold text-[#0B3F3A] mt-1 tabular-nums">{kpis.total}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">حجوزات معتمدة</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{kpis.approved}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">بانتظار الاعتماد</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">{kpis.pending}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">إجمالي الزوار المسجلين</div>
          <div className="text-2xl font-extrabold text-[#146C64] mt-1 tabular-nums">{kpis.visitors}</div>
        </div>
      </div>

      {/* Controls & Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-1 flex-wrap gap-3">
          <div className="relative flex-1 min-w-56">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم الزائر، الجوال، الهوية، أو رقم الحجز..."
              className="w-full pr-10 pl-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#146C64]"
            />
          </div>
          <select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="all">جميع الرحلات</option>
            {programs.map((p) => (
              <option key={p.id} value={p.key}>
                {p.title}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="all">كل الحالات</option>
            <option value="approved">المعتمدة</option>
            <option value="pending">بانتظار الاعتماد</option>
            <option value="cancelled">الملغية</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold hover:bg-[#0F524C] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>حجز يدوي</span>
          </button>
          <button
            type="button"
            onClick={() => reportRef.current && exportElementAsPng(reportRef.current, 'تقرير-الحجوزات')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => reportRef.current && exportElementAsPdf(reportRef.current, 'تقرير-الحجوزات')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة</span>
          </button>
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {filtered.map((bk) => (
          <div
            key={bk.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-bold text-[#0B3F3A] tabular-nums">#{bk.id}</span>
                  <span>·</span>
                  <span>{formatDateTimeAr(bk.createdAt)}</span>
                  <span>·</span>
                  <span dir="ltr" className="font-semibold text-slate-700">
                    {bk.phone}
                  </span>
                </div>
                <h3 className="font-bold text-base text-[#112A28] mt-1">{bk.tripTitle}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === bk.id}
                  onClick={() => handleToggleApprove(bk)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    bk.approved
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  {bk.approved ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>معتمد (إلغاء الاعتماد)</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4" />
                      <span>اعتماد الحجز + إشعار</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5 bg-[#F6F9F8] border border-slate-200 rounded-xl px-2.5 py-1.5">
                  <Bus className="w-3.5 h-3.5 text-[#146C64]" />
                  <select
                    value={bk.busNumber || ''}
                    onChange={(e) => handleBusChange(bk, e.target.value)}
                    className="bg-transparent text-xs font-bold focus:outline-none"
                  >
                    <option value="">بدون باص</option>
                    {['1', '2', '3', '4', '5', '6'].map((num) => (
                      <option key={num} value={num}>
                        باص {num}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Visitors Summary & Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="md:col-span-2 space-y-1.5">
                <div className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#146C64]" />
                  <span>الزوار ({bk.visitors.length}):</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {bk.visitors.map((v, i) => (
                    <div
                      key={i}
                      className="px-3 py-2 rounded-xl bg-[#F6F9F8] border border-slate-200/70 flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-[#112A28] truncate">
                        {i + 1}. {v.name}
                      </span>
                      <span dir="ltr" className="text-[11px] text-slate-500 tabular-nums shrink-0">
                        {v.idNum || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F6F9F8] border border-slate-200/70 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">الإجمالي:</span>
                  <span className="font-extrabold text-[#0B3F3A] tabular-nums">
                    {formatNumber(bk.total)} ر.س
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">النوع:</span>
                  <span className="font-semibold">
                    {bk.transportOnly ? 'مواصلات فقط' : bk.bookingCategory === 'hotel' ? 'سكن فقط' : 'رحلة متكاملة'}
                  </span>
                </div>
                {bk.adminNotes && (
                  <div className="pt-1 text-[11px] text-amber-800 border-t border-slate-200/60">
                    ملاحظة: {bk.adminNotes}
                  </div>
                )}
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMsgModalBooking(bk);
                  setMsgTitle(`تحديث بخصوص حجزكم #${bk.id.slice(-5)}`);
                  setMsgBody('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#146C64]/10 text-[#0F524C] text-xs font-bold hover:bg-[#146C64]/20 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>إرسال إشعار / رسالة</span>
              </button>

              <button
                type="button"
                onClick={() => openRoomModal(bk)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                <span>أرقام الغرف</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenInvoice(bk)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>إصدار فاتورة</span>
              </button>

              <button
                type="button"
                onClick={() => openEditModal(bk)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                <span>تعديل</span>
              </button>

              <button
                type="button"
                onClick={() => setDeleteTarget(bk)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer mr-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف</span>
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            لا توجد حجوزات مطابقة للبحث.
          </div>
        )}
      </div>

      {/* Hidden A4 Printable Report */}
      <div className="hidden print:block">
        <div ref={reportRef} className="bg-white p-6 text-right" dir="rtl">
          <div className="flex items-center justify-between border-b-2 border-[#146C64] pb-3 mb-4">
            <div className="flex items-center gap-3">
              <img src={CAMPAIGN_LOGO_URL} alt="الشعار" className="w-12 h-12 object-cover rounded-lg" />
              <div>
                <h2 className="font-bold text-lg text-[#0B3F3A]">حملة سفراء العليوات بالقطيف</h2>
                <p className="text-xs text-slate-500">تقرير الحجوزات العام ({filtered.length} طلب)</p>
              </div>
            </div>
            <div className="text-xs text-slate-500">{new Date().toLocaleDateString('ar-SA')}</div>
          </div>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#146C64] text-white">
                <th className="border border-slate-300 p-2">#</th>
                <th className="border border-slate-300 p-2">الرحلة</th>
                <th className="border border-slate-300 p-2">الزائر الرئيسي</th>
                <th className="border border-slate-300 p-2">الجوال</th>
                <th className="border border-slate-300 p-2">العدد</th>
                <th className="border border-slate-300 p-2">المبلغ</th>
                <th className="border border-slate-300 p-2">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b, i) => (
                <tr key={b.id}>
                  <td className="border border-slate-300 p-2 tabular-nums">{i + 1}</td>
                  <td className="border border-slate-300 p-2">{b.tripTitle}</td>
                  <td className="border border-slate-300 p-2">{b.visitors[0]?.name || '—'}</td>
                  <td className="border border-slate-300 p-2 tabular-nums">{b.phone}</td>
                  <td className="border border-slate-300 p-2 tabular-nums">{b.visitors.length}</td>
                  <td className="border border-slate-300 p-2 tabular-nums">{formatNumber(b.total)}</td>
                  <td className="border border-slate-300 p-2">{b.approved ? 'معتمد' : 'معلق'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Direct Client Message Modal */}
      {msgModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSendDirectMessage}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">إرسال إشعار ورسالة للعميل</h4>
              <button type="button" onClick={() => setMsgModalBooking(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="text-xs text-slate-600">
              المستلم: <strong>{msgModalBooking.visitors[0]?.name}</strong> ({msgModalBooking.phone})
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">عنوان الإشعار</label>
              <input
                type="text"
                required
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">نص الرسالة</label>
              <textarea
                rows={4}
                required
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="اكتب تعليمات التجمع، موعد التحرك، أو أي رسالة للعميل..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgModalBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال الآن</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveBookingEdits}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">تعديل الحجز #{editModalBooking.id}</h4>
              <button type="button" onClick={() => setEditModalBooking(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">جوال التواصل</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">المبلغ الإجمالي</label>
                  <input
                    type="number"
                    value={editTotal}
                    onChange={(e) => setEditTotal(Number(e.target.value || 0))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">ملاحظات الإدارة للعميل</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="space-y-2">
                <div className="text-xs font-bold">بيانات الزوار</div>
                {editVisitors.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#F6F9F8]">
                    <input
                      type="text"
                      value={v.name}
                      onChange={(e) =>
                        setEditVisitors((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      placeholder="الاسم"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={v.idNum}
                      onChange={(e) =>
                        setEditVisitors((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, idNum: e.target.value } : item))
                        )
                      }
                      placeholder="الهوية"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-left"
                    />
                    <select
                      value={v.gender || 'm'}
                      onChange={(e) =>
                        setEditVisitors((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, gender: e.target.value as 'm' | 'f' } : item
                          )
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    >
                      <option value="m">ذكر</option>
                      <option value="f">أنثى</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModalBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
              >
                حفظ التعديلات
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Room Numbers Modal */}
      {roomModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveRoomNumbers}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">أرقام غرف الفندق</h4>
              <button type="button" onClick={() => setRoomModalBooking(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {roomModalBooking.visitors.map((v, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold truncate">{v.name}</span>
                  <input
                    type="text"
                    value={roomInputs[String(i)] || ''}
                    onChange={(e) =>
                      setRoomInputs((prev) => ({ ...prev, [String(i)]: e.target.value }))
                    }
                    placeholder="رقم الغرفة"
                    className="w-28 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-center"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRoomModalBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
              >
                حفظ الغرف
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Booking Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateManual}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">إضافة حجز يدوي</h4>
              <button type="button" onClick={() => setManualOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">الرحلة</label>
              <select
                value={manualProgramId}
                onChange={(e) => setManualProgramId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">ربط بحساب عميل مسجل (اختياري)</label>
              <select
                value={manualClientUid}
                onChange={(e) => {
                  setManualClientUid(e.target.value);
                  const found = clients.find((c) => c.uid === e.target.value);
                  if (found) {
                    if (found.phone) setManualPhone(found.phone);
                    if (found.displayName) setManualName(found.displayName);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="">زائر مباشر بدون ربط حساب</option>
                {clients.map((c) => (
                  <option key={c.uid} value={c.uid}>
                    {c.displayName} ({c.phone || c.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">اسم الزائر *</label>
                <input
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الهوية *</label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={manualIdNum}
                  onChange={(e) => setManualIdNum(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-left"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الجوال *</label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-left"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">المبلغ الإجمالي</label>
                <input
                  type="number"
                  value={manualTotal}
                  onChange={(e) => setManualTotal(Number(e.target.value || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs tabular-nums"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={manualApproved}
                onChange={(e) => setManualApproved(e.target.checked)}
                className="accent-[#146C64]"
              />
              <span>اعتماد الحجز مباشرة</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
              >
                حفظ الحجز
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm p-6 space-y-4 shadow-xl text-center">
            <h4 className="font-bold text-base text-rose-700">تأكيد حذف الحجز</h4>
            <p className="text-xs text-slate-600">
              هل أنت متأكد من حذف حجز ({deleteTarget.visitors[0]?.name})؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
