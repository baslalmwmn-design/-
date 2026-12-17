import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Booking,
  HotelOption,
  NotificationMessage,
  Program,
  UserProfile,
} from '../types';
import { DEFAULT_HOTELS, DEFAULT_PROGRAMS, DEFAULT_SITE_CONFIG } from './defaults';
import { OperationType, db, handleFirestoreError, toSafeId } from './firebase';

function clip(val: string | undefined | null, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

export async function fetchPublicPrograms(): Promise<Program[]> {
  const path = 'programs';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Program), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicHotels(): Promise<HotelOption[]> {
  const path = 'hotels';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as HotelOption), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicSiteConfig() {
  const path = 'settings/siteConfig';
  try {
    const snap = await getDoc(doc(db, 'settings', 'siteConfig'));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchSettingDoc<T = Record<string, unknown>>(settingId: string): Promise<T | null> {
  const safeId = toSafeId(settingId, 'setting');
  const path = `settings/${safeId}`;
  try {
    const snap = await getDoc(doc(db, 'settings', safeId));
    return snap.exists() ? (snap.data() as T) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSettingDoc(settingId: string, data: Record<string, unknown>): Promise<void> {
  const safeId = toSafeId(settingId, 'setting');
  const path = `settings/${safeId}`;
  try {
    await setDoc(
      doc(db, 'settings', safeId),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSheetMetaDoc(metaId: string, data: Record<string, unknown>): Promise<void> {
  const safeId = toSafeId(metaId, 'meta');
  const path = `sheetMeta/${safeId}`;
  try {
    await setDoc(
      doc(db, 'sheetMeta', safeId),
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSheetMetaDoc<T = Record<string, unknown>>(metaId: string): Promise<T | null> {
  const safeId = toSafeId(metaId, 'meta');
  const path = `sheetMeta/${safeId}`;
  try {
    const snap = await getDoc(doc(db, 'sheetMeta', safeId));
    return snap.exists() ? (snap.data() as T) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveProgram(program: Program, isNew = false): Promise<string> {
  const id = toSafeId(program.id || program.key, 'prog');
  const path = `programs/${id}`;
  const cleanPayload: Record<string, unknown> = {
    key: id,
    title: clip(program.title || 'رحلة جديدة', 160),
    destination: clip(program.destination, 100),
    tripType: clip(program.tripType, 60),
    goHijri: clip(program.goHijri, 60),
    goGreg: clip(program.goGreg, 60),
    retHijri: clip(program.retHijri, 60),
    retGreg: clip(program.retGreg, 60),
    duration: clip(program.duration, 60),
    hotel: clip(program.hotel, 160),
    airline: clip(program.airline, 100),
    imgUrl: clip(program.imgUrl, 600),
    notes: clip(program.notes, 1200),
    order: Number(program.order || 0),
    soldOut: Boolean(program.soldOut),
    mealOption: program.mealOption || 'none',
    mealDesc: clip(program.mealDesc, 200),
    mealPrice: Math.max(0, Number(program.mealPrice || 0)),
    extraSeatPrice: Math.max(0, Number(program.extraSeatPrice || 0)),
    transportOnly: Boolean(program.transportOnly),
    transportOnlyPrice: Math.max(0, Number(program.transportOnlyPrice || 0)),
    prices: program.prices || { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
    features: (program.features || []).map((f) => clip(f, 150)).filter(Boolean).slice(0, 25),
    legs: (program.legs || []).slice(0, 12),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'programs', id);
    if (isNew) {
      await setDoc(ref, { ...cleanPayload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, { ...cleanPayload, createdAt: serverTimestamp() });
      } else {
        await updateDoc(ref, cleanPayload);
      }
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProgramById(id: string): Promise<void> {
  const safeId = toSafeId(id, 'prog');
  const path = `programs/${safeId}`;
  try {
    await deleteDoc(doc(db, 'programs', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveHotelOption(hotel: HotelOption, isNew = false): Promise<string> {
  const id = toSafeId(hotel.id, 'hotel');
  const path = `hotels/${id}`;
  const cleanPayload = {
    title: clip(hotel.title || 'فندق جديد', 160),
    city: clip(hotel.city, 80),
    imgUrl: clip(hotel.imgUrl, 600),
    notes: clip(hotel.notes, 1000),
    order: Number(hotel.order || 0),
    prices: hotel.prices || { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
    updatedAt: serverTimestamp(),
  };
  try {
    const ref = doc(db, 'hotels', id);
    if (isNew) {
      await setDoc(ref, { ...cleanPayload, createdAt: serverTimestamp() });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, { ...cleanPayload, createdAt: serverTimestamp() });
      } else {
        await updateDoc(ref, cleanPayload);
      }
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHotelOptionById(id: string): Promise<void> {
  const safeId = toSafeId(id, 'hotel');
  const path = `hotels/${safeId}`;
  try {
    await deleteDoc(doc(db, 'hotels', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultCatalogIfEmpty(): Promise<void> {
  const existingPrograms = await fetchPublicPrograms();
  if (existingPrograms.length === 0) {
    for (const p of DEFAULT_PROGRAMS) {
      await saveProgram(p, true);
    }
  }
  const existingHotels = await fetchPublicHotels();
  if (existingHotels.length === 0) {
    for (const h of DEFAULT_HOTELS) {
      await saveHotelOption(h, true);
    }
  }
  const existingSite = await fetchPublicSiteConfig();
  if (!existingSite) {
    await saveSettingDoc('siteConfig', DEFAULT_SITE_CONFIG as unknown as Record<string, unknown>);
  }
}

export async function createBookingRecord(
  input: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = toSafeId(`bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `bookings/${id}`;
  const cleanVisitors = (input.visitors || []).slice(0, 60).map((v) => ({
    name: clip(v.name, 120),
    idNum: clip(v.idNum, 40),
    dob: clip(v.dob, 30),
    nationality: clip(v.nationality || 'سعودي', 50),
    busSeat: clip(v.busSeat, 40),
    meal: v.meal || '',
    gender: v.gender || 'm',
  }));

  const payload = {
    userId: toSafeId(input.userId, 'user'),
    bookingCategory: input.bookingCategory || 'trip',
    tripKey: clip(input.tripKey, 100),
    tripTitle: clip(input.tripTitle || 'رحلة', 180),
    hotelId: clip(input.hotelId, 100),
    hotelTitle: clip(input.hotelTitle, 180),
    goDate: clip(input.goDate, 60),
    retDate: clip(input.retDate, 60),
    nights: Math.min(90, Math.max(0, Number(input.nights || 0))),
    phone: clip(input.phone, 30),
    transportOnly: Boolean(input.transportOnly),
    extraSeats: Math.min(50, Math.max(0, Number(input.extraSeats || 0))),
    extraMeals: Math.min(50, Math.max(0, Number(input.extraMeals || 0))),
    rooms: input.rooms || {},
    visitors: cleanVisitors.length > 0 ? cleanVisitors : [{ name: 'زائر', idNum: '', dob: '', nationality: 'سعودي', busSeat: '', meal: '', gender: 'm' }],
    total: Math.max(0, Number(input.total || 0)),
    approved: Boolean(input.approved),
    status: input.status || (input.approved ? 'approved' : 'pending'),
    busNumber: clip(input.busNumber, 30),
    roomNos: input.roomNos || {},
    mealAdj: input.mealAdj || {},
    adminNotes: clip(input.adminNotes, 500),
    invoiceData: input.invoiceData || {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'bookings', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookingFields(
  bookingId: string,
  updates: Partial<Booking>
): Promise<void> {
  const id = toSafeId(bookingId, 'bk');
  const path = `bookings/${id}`;
  const cleanUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.tripKey === 'string') cleanUpdates.tripKey = clip(updates.tripKey, 100);
  if (typeof updates.tripTitle === 'string') cleanUpdates.tripTitle = clip(updates.tripTitle, 180);
  if (typeof updates.goDate === 'string') cleanUpdates.goDate = clip(updates.goDate, 60);
  if (typeof updates.retDate === 'string') cleanUpdates.retDate = clip(updates.retDate, 60);
  if (typeof updates.phone === 'string') cleanUpdates.phone = clip(updates.phone, 30);
  if (typeof updates.transportOnly === 'boolean') cleanUpdates.transportOnly = updates.transportOnly;
  if (typeof updates.extraSeats === 'number') cleanUpdates.extraSeats = Math.max(0, Math.min(50, updates.extraSeats));
  if (typeof updates.extraMeals === 'number') cleanUpdates.extraMeals = Math.max(0, Math.min(50, updates.extraMeals));
  if (updates.rooms) cleanUpdates.rooms = updates.rooms;
  if (updates.visitors) cleanUpdates.visitors = updates.visitors.slice(0, 60);
  if (typeof updates.total === 'number') cleanUpdates.total = Math.max(0, updates.total);
  if (typeof updates.approved === 'boolean') cleanUpdates.approved = updates.approved;
  if (updates.status) cleanUpdates.status = updates.status;
  if (typeof updates.busNumber === 'string') cleanUpdates.busNumber = clip(updates.busNumber, 30);
  if (updates.roomNos) cleanUpdates.roomNos = updates.roomNos;
  if (updates.mealAdj) cleanUpdates.mealAdj = updates.mealAdj;
  if (typeof updates.adminNotes === 'string') cleanUpdates.adminNotes = clip(updates.adminNotes, 500);
  if (updates.invoiceData) cleanUpdates.invoiceData = updates.invoiceData;

  try {
    await updateDoc(doc(db, 'bookings', id), cleanUpdates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelClientBooking(bookingId: string): Promise<void> {
  const id = toSafeId(bookingId, 'bk');
  const path = `bookings/${id}`;
  try {
    await updateDoc(doc(db, 'bookings', id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookingById(bookingId: string): Promise<void> {
  const id = toSafeId(bookingId, 'bk');
  const path = `bookings/${id}`;
  try {
    await deleteDoc(doc(db, 'bookings', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function sendClientNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: 'status' | 'message' | 'broadcast';
  bookingId?: string;
  senderName?: string;
}): Promise<string> {
  const id = toSafeId(`ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `notifications/${id}`;
  const payload: Record<string, unknown> = {
    userId: params.userId === 'all' ? 'all' : toSafeId(params.userId, 'user'),
    title: clip(params.title || 'إشعار من الحملة', 140),
    message: clip(params.message || 'تحديث بخصوص طلبكم', 1000),
    type: params.type,
    senderName: clip(params.senderName || 'إدارة حملة سفراء العليوات بالقطيف', 100),
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.bookingId) {
    payload.bookingId = clip(params.bookingId, 128);
  }

  try {
    await setDoc(doc(db, 'notifications', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationAsRead(notifId: string): Promise<void> {
  const id = toSafeId(notifId, 'ntf');
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markBroadcastAsRead(uid: string, notifId: string, existingIds: string[] = []): Promise<void> {
  const safeUid = toSafeId(uid, 'user');
  const path = `users/${safeUid}`;
  const merged = Array.from(new Set([...existingIds, notifId])).slice(-100);
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      readBroadcastIds: merged,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserNotificationPref(uid: string, enabled: boolean): Promise<void> {
  const safeUid = toSafeId(uid, 'user');
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      notificationsEnabled: enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllClientsAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBookingsAdmin(): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Booking), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchClientBookings(uid: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Booking), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllNotificationsAdmin(): Promise<NotificationMessage[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as NotificationMessage), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
