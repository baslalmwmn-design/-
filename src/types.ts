export type AuthMethod = 'google' | 'phone';
export type UserRole = 'client' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  authMethod: AuthMethod;
  role: UserRole;
  notificationsEnabled: boolean;
  readBroadcastIds?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Visitor {
  name: string;
  idNum: string;
  dob: string;
  nationality: string;
  busSeat: string;
  meal: '' | 'yes' | 'no';
  gender?: 'm' | 'f';
}

export interface TripLeg {
  country: string;
  hotel: string;
  nights: string;
  checkIn?: string;
  checkOut?: string;
}

export interface Program {
  id: string;
  key: string;
  title: string;
  destination: string;
  tripType: string;
  goHijri: string;
  goGreg: string;
  retHijri: string;
  retGreg: string;
  duration: string;
  hotel: string;
  airline: string;
  imgUrl: string;
  notes: string;
  order: number;
  soldOut: boolean;
  mealOption: 'none' | 'free' | 'ondemand';
  mealDesc: string;
  mealPrice: number;
  extraSeatPrice: number;
  transportOnly: boolean;
  transportOnlyPrice: number;
  prices: Record<string, number>;
  features: string[];
  legs?: TripLeg[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HotelOption {
  id: string;
  title: string;
  city: string;
  imgUrl: string;
  notes: string;
  order: number;
  prices: Record<string, number>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BookingStatus = 'pending' | 'approved' | 'cancelled';

export interface BookingInvoiceData {
  invoiceNo?: string;
  paidAmount?: number;
  paymentMethod?: string;
  receivedFrom?: string;
  notes?: string;
  issuedAt?: string;
}

export interface Booking {
  id: string;
  userId: string;
  bookingCategory: 'trip' | 'hotel';
  tripKey: string;
  tripTitle: string;
  hotelId?: string;
  hotelTitle?: string;
  goDate: string;
  retDate: string;
  nights?: number;
  phone: string;
  transportOnly: boolean;
  extraSeats: number;
  extraMeals: number;
  rooms: Record<string, number>;
  visitors: Visitor[];
  total: number;
  approved: boolean;
  status: BookingStatus;
  busNumber: string;
  roomNos: Record<string, string>;
  mealAdj: Record<string, string>;
  adminNotes: string;
  invoiceData?: BookingInvoiceData;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationMessage {
  id: string;
  userId: string; // client UID or 'all'
  title: string;
  message: string;
  type: 'status' | 'message' | 'broadcast';
  bookingId?: string;
  senderName: string;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LatestTripItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  imgUrl: string;
}

export interface SiteConfig {
  brandName: string;
  brandSub: string;
  logoUrl: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroVideoUrl: string;
  heroImg1: string;
  heroImg2: string;
  heroImg3: string;
  primaryColor: string;
  accentColor: string;
  wizardTitle: string;
  wizardNote: string;
  footerDesc: string;
  phone1: string;
  phone2: string;
  whatsappNumber: string;
  email: string;
  instagram: string;
  address: string;
  latestTrips: LatestTripItem[];
  updatedAt?: unknown;
}

export interface InvoiceConfig {
  campaignName: string;
  subtitle: string;
  phone: string;
  address: string;
  logoUrl: string;
  bankName: string;
  iban: string;
  note: string;
  nextNumber: number;
  updatedAt?: unknown;
}

export interface SheetLayoutItem {
  id: string;
  label: string;
  visible: boolean;
  fontSize?: number;
}

export interface SheetConfig {
  title: string;
  subtitle: string;
  supervisorName: string;
  supervisorPhone: string;
  bgUrl: string;
  headerBg: string;
  accentColor: string;
  hiddenElements: string[];
  updatedAt?: unknown;
}

export interface SeatAssignment {
  bookingId: string;
  visitorIdx: number;
  name: string;
  phone: string;
  gender?: 'm' | 'f';
  blocked?: boolean;
}

export interface BusData {
  busNumber: string;
  template: '1' | '2' | '3';
  seats: Record<string, SeatAssignment>;
}

export interface BusSeatingStore {
  byTrip: Record<string, BusData[]>;
  bgUrl: string;
  logoUrl: string;
  labelWidthMm: number;
  labelHeightMm: number;
  updatedAt?: unknown;
}
