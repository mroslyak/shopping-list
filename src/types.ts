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
  createdAt: number;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: CategoryId;
  checked: boolean;
  addedByUid: string;
  addedByName: string;
  addedAt: number;
  checkedByUid: string | null;
  checkedByName: string | null;
  checkedAt: number | null;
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
}

export interface UpdateItemInput {
  name: string;
  quantity: string;
  category: CategoryId;
}
