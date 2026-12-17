/**
 * Phase 0 Security Test Specification for Firestore Rules
 * Verifies the "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: { uid: string; email?: string; email_verified?: boolean; phone_number?: string } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Role Escalation on Registration',
    collectionPath: '/users/userA',
    operation: 'create',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: {
      uid: 'userA',
      displayName: 'Attacker',
      email: 'userA@example.com',
      phone: '0500000000',
      authMethod: 'google',
      role: 'admin',
      notificationsEnabled: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Update Ghost Field Injection',
    collectionPath: '/users/userA',
    operation: 'create',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: {
      uid: 'userA',
      displayName: 'Attacker',
      email: 'userA@example.com',
      phone: '0500000000',
      authMethod: 'google',
      role: 'client',
      notificationsEnabled: false,
      isSuperAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    collectionPath: '/users/userA',
    operation: 'get',
    actor: { uid: 'userB', email: 'userB@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Admin Spoof',
    collectionPath: '/programs/prog1',
    operation: 'create',
    actor: { uid: 'spoofUid', email: 'mshjs747@gmail.com', email_verified: false },
    payload: { key: 'prog1', title: 'Spoofed Trip' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Self-Approved Booking Create',
    collectionPath: '/bookings/b1',
    operation: 'create',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: {
      userId: 'userA',
      bookingCategory: 'trip',
      tripTitle: 'رحلة العمرة',
      phone: '0501234567',
      rooms: { '2': 1 },
      visitors: [{ name: 'زائر أول ثاني' }],
      total: 1000,
      approved: true,
      status: 'approved',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Booking Ownership Hijack',
    collectionPath: '/bookings/b2',
    operation: 'create',
    actor: { uid: 'userB', email: 'userB@example.com', email_verified: true },
    payload: {
      userId: 'userA',
      bookingCategory: 'trip',
      tripTitle: 'رحلة العمرة',
      phone: '0501234567',
      rooms: { '2': 1 },
      visitors: [{ name: 'زائر أول ثاني' }],
      total: 1000,
      approved: false,
      status: 'pending',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client Price & Approval Tampering on Update',
    collectionPath: '/bookings/b1',
    operation: 'update',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { total: 1, approved: true, status: 'approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Terminal State Bypass (Approved -> Pending)',
    collectionPath: '/bookings/b_approved',
    operation: 'update',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Document ID Poisoning (>128 chars)',
    collectionPath: `/bookings/${'x'.repeat(160)}`,
    operation: 'create',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { userId: 'userA', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Spoofing Admin Broadcast Notification',
    collectionPath: '/notifications/n1',
    operation: 'create',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: {
      userId: 'all',
      title: 'Fake Alert',
      message: 'Fake message',
      type: 'broadcast',
      senderName: 'Admin',
      read: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Mutating Shared Broadcast Notification',
    collectionPath: '/notifications/bcast1',
    operation: 'update',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    payload: { read: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client Reading Admin Operational Settings',
    collectionPath: '/settings/invoiceConfig',
    operation: 'get',
    actor: { uid: 'userA', email: 'userA@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
