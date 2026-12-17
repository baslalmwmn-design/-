import React, { useState } from 'react';
import {
  BarChart3,
  Building2,
  Bus,
  ClipboardList,
  Database,
  FileSpreadsheet,
  Megaphone,
  Palette,
  Plane,
  Receipt,
  RefreshCw,
  Users,
} from 'lucide-react';
import { seedDefaultCatalogIfEmpty } from '../../lib/firestoreService';
import {
  Booking,
  HotelOption,
  NotificationMessage,
  Program,
  SiteConfig,
  UserProfile,
} from '../../types';
import { BookingsTab } from './BookingsTab';
import { BusesTab } from './BusesTab';
import { ClientsMessagesTab } from './ClientsMessagesTab';
import { HotelRosterTab } from './HotelRosterTab';
import { InvoicesTab } from './InvoicesTab';
import { SiteDesignTab } from './SiteDesignTab';
import { SmayaSheetTab } from './SmayaSheetTab';
import { StatsTab } from './StatsTab';
import { TripsHotelsTab } from './TripsHotelsTab';
import { VisitorsDataTab } from './VisitorsDataTab';

export type AdminTabKey =
  | 'bookings'
  | 'clients'
  | 'stats'
  | 'trips'
  | 'smaya'
  | 'hotels'
  | 'visitors'
  | 'invoices'
  | 'buses'
  | 'design';

interface AdminDashboardProps {
  bookings: Booking[];
  programs: Program[];
  hotels: HotelOption[];
  clients: UserProfile[];
  notifications: NotificationMessage[];
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (cfg: SiteConfig) => void;
  onRefreshAll: () => Promise<void>;
}

const TABS: { key: AdminTabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'bookings', label: 'الحجوزات', icon: ClipboardList },
  { key: 'clients', label: 'العملاء والرسائل', icon: Megaphone },
  { key: 'stats', label: 'الإحصائيات', icon: BarChart3 },
  { key: 'trips', label: 'الرحلات والفنادق', icon: Plane },
  { key: 'smaya', label: 'كشف سمايا', icon: FileSpreadsheet },
  { key: 'hotels', label: 'الفنادق والوجبات', icon: Building2 },
  { key: 'visitors', label: 'بيانات الزوار', icon: Users },
  { key: 'invoices', label: 'الفواتير', icon: Receipt },
  { key: 'buses', label: 'الباصات والملصقات', icon: Bus },
  { key: 'design', label: 'تصميم الموقع', icon: Palette },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  bookings,
  programs,
  hotels,
  clients,
  notifications,
  siteConfig,
  onUpdateSiteConfig,
  onRefreshAll,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('bookings');
  const [invoiceBookingId, setInvoiceBookingId] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSeedCatalog = async () => {
    setRefreshing(true);
    try {
      await seedDefaultCatalogIfEmpty();
      await onRefreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Admin Subheader */}
      <div className="no-print bg-[#0B3F3A] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={siteConfig.logoUrl}
            alt={siteConfig.brandName}
            className="w-12 h-12 rounded-xl bg-white p-0.5 object-cover"
          />
          <div>
            <h1 className="font-extrabold text-lg sm:text-xl">
              لوحة إدارة {siteConfig.brandName}
            </h1>
            <p className="text-xs text-emerald-100/80">
              إدارة الحجوزات، إرسال الإشعارات، الكشوفات، الفواتير، الباصات وتخصيص الموقع
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSeedCatalog}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>حفظ البيانات الافتراضية بقاعدة البيانات</span>
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C89D46] hover:bg-[#B88D38] text-[#092C29] text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>تحديث البيانات</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#146C64] text-white border-[#146C64]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'bookings' && (
          <BookingsTab
            bookings={bookings}
            programs={programs}
            clients={clients}
            onRefresh={onRefreshAll}
            onOpenInvoice={(bk) => {
              setInvoiceBookingId(bk.id);
              setActiveTab('invoices');
            }}
          />
        )}

        {activeTab === 'clients' && (
          <ClientsMessagesTab
            clients={clients}
            notifications={notifications}
            onRefresh={onRefreshAll}
          />
        )}

        {activeTab === 'stats' && <StatsTab bookings={bookings} programs={programs} />}

        {activeTab === 'trips' && (
          <TripsHotelsTab
            programs={programs}
            hotels={hotels}
            siteConfig={siteConfig}
            onRefresh={onRefreshAll}
          />
        )}

        {activeTab === 'smaya' && <SmayaSheetTab bookings={bookings} programs={programs} />}

        {activeTab === 'hotels' && (
          <HotelRosterTab bookings={bookings} programs={programs} onRefresh={onRefreshAll} />
        )}

        {activeTab === 'visitors' && <VisitorsDataTab bookings={bookings} programs={programs} />}

        {activeTab === 'invoices' && (
          <InvoicesTab
            bookings={bookings}
            initialBookingId={invoiceBookingId}
            onRefresh={onRefreshAll}
          />
        )}

        {activeTab === 'buses' && <BusesTab bookings={bookings} programs={programs} />}

        {activeTab === 'design' && (
          <SiteDesignTab siteConfig={siteConfig} onUpdated={onUpdateSiteConfig} />
        )}
      </div>
    </div>
  );
};
