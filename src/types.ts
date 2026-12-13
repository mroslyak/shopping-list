export type CategoryId =
  | 'produce'
  | 'dairy'
  | 'bakery'
  | 'meat'
  | 'pantry'
  | 'frozen'
  | 'drinks'
  | 'household'
  | 'other';

export const DEFAULT_STORES = ["Trader Joe's", 'Costco', 'Whole Foods', 'Target'];

export const EXPIRATION_PRESETS: { label: string; shortLabel: string; days: number | null }[] = [
  { label: 'Never', shortLabel: 'Never', days: null },
  { label: '1 day', shortLabel: '1d', days: 1 },
  { label: '3 days', shortLabel: '3d', days: 3 },
  { label: '7 days', shortLabel: '7d', days: 7 },
  { label: '14 days', shortLabel: '14d', days: 14 },
  { label: '30 days', shortLabel: '30d', days: 30 },
];

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

export interface ListMember {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  joinedAt: number; // ms epoch
}

export interface GroceryList {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  memberIds: string[];
  members: Record<string, ListMember>;
  stores: string[];
  autoExpireDays: number | null; // default expiration for newly added items (null = never)
  createdAt: number;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: CategoryId;
  store: string; // empty string means "Any store"
  checked: boolean;
  addedByUid: string;
  addedByName: string;
  addedAt: number;
  checkedByUid: string | null;
  checkedByName: string | null;
  checkedAt: number | null;
  expiresAt: number | null; // ms epoch; null = never expires
  updatedAt: number;
}

export type AuditAction = 'added' | 'checked' | 'unchecked' | 'edited' | 'removed';

export interface AuditEvent {
  id: string;
  itemId: string;
  itemName: string;
  action: AuditAction;
  details?: string;
  actorId: string;
  actorName: string;
  actorPhotoURL: string | null;
  createdAt: number; // ms epoch
  expiresAt: number; // ms epoch (createdAt + 7 days)
}

export interface NewItemInput {
  name: string;
  quantity?: string;
  category?: CategoryId;
  store?: string;
  expireInDays?: number | null;
}

export interface UpdateItemInput {
  name: string;
  quantity: string;
  category: CategoryId;
  store: string;
  expiresAt: number | null;
}

export interface UpdateListSettingsInput {
  stores?: string[];
  autoExpireDays?: number | null;
}
