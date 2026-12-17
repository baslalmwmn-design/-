import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AuthModal } from './components/auth/AuthModal';
import { ClientPortalView } from './components/client/ClientPortalView';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { BookingWizardModal } from './components/visitor/BookingWizardModal';
import { HomeView } from './components/visitor/HomeView';
import { AppView, Navbar } from './components/visitor/Navbar';
import { TripsView } from './components/visitor/TripsView';
import { DEFAULT_HOTELS, DEFAULT_PROGRAMS, DEFAULT_SITE_CONFIG } from './lib/defaults';
import {
  OperationType,
  auth,
  checkIsAdmin,
  db,
  handleFirestoreError,
  triggerBrowserNotification,
  upsertUserProfile,
} from './lib/firebase';
import {
  fetchAllBookingsAdmin,
  fetchAllClientsAdmin,
  fetchAllNotificationsAdmin,
  fetchPublicHotels,
  fetchPublicPrograms,
  fetchPublicSiteConfig,
} from './lib/firestoreService';
import {
  Booking,
  HotelOption,
  NotificationMessage,
  Program,
  SiteConfig,
  UserProfile,
} from './types';

function MainApp() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Public Catalog
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [programs, setPrograms] = useState<Program[]>(DEFAULT_PROGRAMS);
  const [hotels, setHotels] = useState<HotelOption[]>(DEFAULT_HOTELS);

  // Client & Admin Live Data
  const [clientBookings, setClientBookings] = useState<Booking[]>([]);
  const [clientNotifications, setClientNotifications] = useState<NotificationMessage[]>([]);
  const [adminBookings, setAdminBookings] = useState<Booking[]>([]);
  const [adminClients, setAdminClients] = useState<UserProfile[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<NotificationMessage[]>([]);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardProgram, setWizardProgram] = useState<Program | null>(null);
  const [wizardHotel, setWizardHotel] = useState<HotelOption | null>(null);

  const initialNotifLoadedRef = useRef(false);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());

  const loadPublicCatalog = useCallback(async () => {
    try {
      const [progs, hots, site] = await Promise.all([
        fetchPublicPrograms(),
        fetchPublicHotels(),
        fetchPublicSiteConfig(),
      ]);
      if (progs.length > 0) setPrograms(progs);
      if (hots.length > 0) setHotels(hots);
      if (site) setSiteConfig({ ...DEFAULT_SITE_CONFIG, ...(site as Partial<SiteConfig>) });
    } catch {
      // Fallback to built-in defaults if offline or unseeded
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    const [bks, clts, ntfs] = await Promise.all([
      fetchAllBookingsAdmin(),
      fetchAllClientsAdmin(),
      fetchAllNotificationsAdmin(),
    ]);
    setAdminBookings(bks);
    setAdminClients(clts);
    setAdminNotifications(ntfs);
  }, []);

  const refreshAll = useCallback(async () => {
    await loadPublicCatalog();
    if (isAdmin) {
      await loadAdminData();
    }
  }, [loadPublicCatalog, isAdmin, loadAdminData]);

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  // Auth State Subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const userSnap = await getDoc(doc(db, 'users', user.uid));
          if (userSnap.exists()) {
            setUserProfile(userSnap.data() as UserProfile);
          } else {
            const method = user.phoneNumber && !user.email ? 'phone' : 'google';
            const created = await upsertUserProfile(user, method);
            setUserProfile(created);
          }
          const adminFlag = await checkIsAdmin(user);
          setIsAdmin(adminFlag);
          if (adminFlag) {
            loadAdminData().catch(() => {});
          }
        } catch {
          setIsAdmin(false);
        }
      } else {
        setUserProfile(null);
        setIsAdmin(false);
        setClientBookings([]);
        setClientNotifications([]);
        setAdminBookings([]);
        setAdminClients([]);
        setAdminNotifications([]);
        initialNotifLoadedRef.current = false;
        seenNotifIdsRef.current.clear();
        if (activeView === 'admin' || activeView === 'client') {
          setActiveView('home');
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadAdminData, activeView]);

  // Live Client Bookings Listener
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid) return;
    const path = 'bookings';
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as Booking), id: d.id }))
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
            const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
            return tb - ta;
          });
        setClientBookings(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, firebaseUser?.uid]);

  // Live Client Notifications & Real-Time Browser Alert Listener
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid) return;
    const path = 'notifications';
    const q = query(collection(db, path), where('userId', 'in', [uid, 'all']), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as NotificationMessage), id: d.id }))
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
            const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
            return tb - ta;
          });

        if (!initialNotifLoadedRef.current) {
          list.forEach((n) => seenNotifIdsRef.current.add(n.id));
          initialNotifLoadedRef.current = true;
        } else {
          list.forEach((n) => {
            if (!seenNotifIdsRef.current.has(n.id)) {
              seenNotifIdsRef.current.add(n.id);
              triggerBrowserNotification(n.title, n.message);
            }
          });
        }
        setClientNotifications(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, firebaseUser?.uid]);

  const unreadCount = useMemo(() => {
    if (!userProfile) return 0;
    const readBroadcasts = userProfile.readBroadcastIds || [];
    return clientNotifications.filter((n) =>
      n.userId === 'all' ? !readBroadcasts.includes(n.id) : !n.read
    ).length;
  }, [clientNotifications, userProfile]);

  const openProgramBooking = (program?: Program) => {
    setWizardHotel(null);
    setWizardProgram(program || null);
    setWizardOpen(true);
  };

  const openHotelBooking = (hotel: HotelOption) => {
    setWizardProgram(null);
    setWizardHotel(hotel);
    setWizardOpen(true);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F9F8] text-[#112A28]">
      <Navbar
        activeView={activeView}
        onNavigate={(v) => {
          if (v === 'client' && !userProfile) {
            setAuthModalOpen(true);
          } else {
            setActiveView(v);
          }
        }}
        onOpenBooking={() => openProgramBooking()}
        onOpenAuth={() => setAuthModalOpen(true)}
        siteConfig={siteConfig}
        userProfile={userProfile}
        isAdmin={isAdmin}
        unreadCount={unreadCount}
      />

      <main>
        {activeView === 'home' && (
          <HomeView
            siteConfig={siteConfig}
            programs={programs}
            onBrowseTrips={() => setActiveView('trips')}
            onBookProgram={openProgramBooking}
            onOpenClientPortal={() => {
              if (userProfile) setActiveView('client');
              else setAuthModalOpen(true);
            }}
          />
        )}

        {activeView === 'trips' && (
          <TripsView
            programs={programs}
            hotels={hotels}
            siteConfig={siteConfig}
            onBookProgram={openProgramBooking}
            onBookHotel={openHotelBooking}
          />
        )}

        {activeView === 'client' && userProfile && (
          <ClientPortalView
            profile={userProfile}
            onProfileUpdated={setUserProfile}
            bookings={clientBookings}
            notifications={clientNotifications}
            onOpenTrips={() => setActiveView('trips')}
          />
        )}

        {activeView === 'admin' && isAdmin && (
          <AdminDashboard
            bookings={adminBookings}
            programs={programs}
            hotels={hotels}
            clients={adminClients}
            notifications={adminNotifications}
            siteConfig={siteConfig}
            onUpdateSiteConfig={setSiteConfig}
            onRefreshAll={refreshAll}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(profile) => {
          setUserProfile(profile);
          if (!wizardOpen) {
            setActiveView('client');
          }
        }}
      />

      <BookingWizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        programs={programs}
        hotels={hotels}
        initialProgram={wizardProgram}
        initialHotel={wizardHotel}
        siteConfig={siteConfig}
        userProfile={userProfile}
        onRequestAuth={() => setAuthModalOpen(true)}
        onBookingCreated={() => {
          if (isAdmin) loadAdminData().catch(() => {});
        }}
        onOpenClientPortal={() => {
          if (userProfile) setActiveView('client');
          else setAuthModalOpen(true);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
