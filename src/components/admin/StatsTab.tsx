import React, { useMemo } from 'react';
import { BarChart3, Building2, CheckCircle2, Clock, Users, Wallet } from 'lucide-react';
import { formatNumber } from '../../lib/exporters';
import { Booking, Program } from '../../types';

interface StatsTabProps {
  bookings: Booking[];
  programs: Program[];
}

export const StatsTab: React.FC<StatsTabProps> = ({ bookings, programs }) => {
  const stats = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const approved = active.filter((b) => b.approved);
    const pending = active.filter((b) => !b.approved);
    const hotelOnly = active.filter((b) => b.bookingCategory === 'hotel');

    const totalRevenue = active.reduce((s, b) => s + Number(b.total || 0), 0);
    const approvedRevenue = approved.reduce((s, b) => s + Number(b.total || 0), 0);
    const pendingRevenue = pending.reduce((s, b) => s + Number(b.total || 0), 0);
    const totalVisitors = active.reduce((s, b) => s + (b.visitors?.length || 0), 0);
    const totalRooms = active.reduce(
      (s, b) => s + Object.values(b.rooms || {}).reduce((rs, cnt) => rs + Number(cnt || 0), 0),
      0
    );

    const byProgram = programs.map((p) => {
      const list = active.filter((b) => b.tripKey === p.key);
      return {
        title: p.title,
        bookingsCount: list.length,
        visitorsCount: list.reduce((s, b) => s + (b.visitors?.length || 0), 0),
        revenue: list.reduce((s, b) => s + Number(b.total || 0), 0),
      };
    });

    return {
      totalRevenue,
      approvedRevenue,
      pendingRevenue,
      totalVisitors,
      totalRooms,
      hotelOnlyCount: hotelOnly.length,
      approvedCount: approved.length,
      pendingCount: pending.length,
      byProgram,
    };
  }, [bookings, programs]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">إجمالي قيمة الحجوزات</div>
            <div className="text-2xl font-extrabold text-[#0B3F3A] mt-1 tabular-nums">
              {formatNumber(stats.totalRevenue)} <span className="text-xs">ر.س</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#146C64]/10 text-[#146C64] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">إيرادات الحجوزات المعتمدة</div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {formatNumber(stats.approvedRevenue)} <span className="text-xs">ر.س</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">مبالغ قيد الانتظار</div>
            <div className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">
              {formatNumber(stats.pendingRevenue)} <span className="text-xs">ر.س</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">إجمالي الزوار الفعليين</div>
            <div className="text-2xl font-extrabold text-[#112A28] mt-1 tabular-nums">
              {stats.totalVisitors}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">إجمالي الغرف المحجوزة</div>
            <div className="text-2xl font-extrabold text-[#112A28] mt-1 tabular-nums">
              {stats.totalRooms}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">حجوزات السكن فقط</div>
            <div className="text-2xl font-extrabold text-[#112A28] mt-1 tabular-nums">
              {stats.hotelOnlyCount}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Breakdown by Program */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-base text-[#0B3F3A]">تفصيل الإحصائيات حسب الرحلة</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-3">الرحلة</th>
                <th className="py-2.5 px-3">عدد الحجوزات</th>
                <th className="py-2.5 px-3">عدد الزوار</th>
                <th className="py-2.5 px-3">الإيراد المتوقع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.byProgram.map((row, i) => (
                <tr key={i}>
                  <td className="py-3 px-3 font-bold text-[#112A28]">{row.title}</td>
                  <td className="py-3 px-3 tabular-nums">{row.bookingsCount}</td>
                  <td className="py-3 px-3 tabular-nums">{row.visitorsCount}</td>
                  <td className="py-3 px-3 font-bold text-[#0B3F3A] tabular-nums">
                    {formatNumber(row.revenue)} ر.س
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
