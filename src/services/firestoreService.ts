import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppUser,
  AuditAction,
  AuditEvent,
  CategoryId,
  GroceryItem,
  GroceryList,
  ListMember,
} from '../types';
import { guessCategory } from '../utils/categories';
import { generateInviteCode, SEVEN_DAYS_MS } from '../utils/time';
import { GroceryDataService, Unsubscribe } from './dataService';
import { getFirestoreDb } from './firebase';

function toMillis(value: unknown, fallback = Date.now()): number {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as Timestamp).toMillis();
  }
  if (typeof value === 'number') return value;
  return fallback;
}

function buildAuditDoc(
  itemId: string,
  itemName: string,
  action: AuditAction,
  user: AppUser,
  details?: string
) {
  const now = Date.now();
  const payload: Record<string, unknown> = {
    itemId,
    itemName,
    action,
    actorId: user.uid,
    actorName: user.displayName,
    actorPhotoURL: user.photoURL,
    createdAt: Timestamp.fromMillis(now),
    // Firestore TTL policy automatically removes audit docs after 7 days
    expiresAt: Timestamp.fromMillis(now + SEVEN_DAYS_MS),
  };
  if (details) {
    payload.details = details;
  }
  return payload;
}

export const firestoreService: GroceryDataService = {
  mode: 'firebase',

  subscribeLists(user, onUpdate, onError): Unsubscribe {
    const db = getFirestoreDb();
    const q = query(
      collection(db, 'lists'),
      where('memberIds', 'array-contains', user.uid)
    );

    return onSnapshot(
      q,
      (snap) => {
        const lists: GroceryList[] = snap.docs
          .map((d) => {
            const data = d.data();
            const rawMembers = (data.members || {}) as Record<string, Record<string, unknown>>;
            const members: Record<string, ListMember> = {};
            for (const [uid, m] of Object.entries(rawMembers)) {
              members[uid] = {
                uid,
                displayName: String(m.displayName || 'Family Member'),
                email: String(m.email || ''),
                photoURL: (m.photoURL as string | null) ?? null,
                joinedAt: toMillis(m.joinedAt),
              };
            }
            return {
              id: d.id,
              name: String(data.name || 'Grocery List'),
              inviteCode: String(data.inviteCode || ''),
              ownerId: String(data.ownerId || ''),
              memberIds: Array.isArray(data.memberIds) ? (data.memberIds as string[]) : [],
              members,
              createdAt: toMillis(data.createdAt),
            };
          })
          .sort((a, b) => a.createdAt - b.createdAt);

        onUpdate(lists);
      },
      (err) => onError(err)
    );
  },

  async createList(user, name): Promise<GroceryList> {
    const db = getFirestoreDb();
    const listRef = doc(collection(db, 'lists'));
    const inviteCode = generateInviteCode();
    const now = Date.now();
    const trimmedName = name.trim() || 'Family Groceries';

    const member: ListMember = {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      joinedAt: now,
    };

    const batch = writeBatch(db);
    batch.set(listRef, {
      name: trimmedName,
      inviteCode,
      ownerId: user.uid,
      memberIds: [user.uid],
      members: {
        [user.uid]: {
          ...member,
          joinedAt: Timestamp.fromMillis(now),
        },
      },
      createdAt: Timestamp.fromMillis(now),
    });

    batch.set(doc(db, 'invites', inviteCode), {
      listId: listRef.id,
      listName: trimmedName,
      createdBy: user.uid,
      createdAt: Timestamp.fromMillis(now),
    });

    await batch.commit();

    return {
      id: listRef.id,
      name: trimmedName,
      inviteCode,
      ownerId: user.uid,
      memberIds: [user.uid],
      members: { [user.uid]: member },
      createdAt: now,
    };
  },

  async joinListByCode(user, inviteCode): Promise<string> {
    const db = getFirestoreDb();
    const normalized = inviteCode.trim().toUpperCase();
    if (!normalized) {
      throw new Error('Please enter an invite code.');
    }

    const inviteSnap = await getDoc(doc(db, 'invites', normalized));
    if (!inviteSnap.exists()) {
      throw new Error('Invite code not found. Double-check the 6-character code.');
    }

    const listId = String(inviteSnap.data().listId || '');
    if (!listId) {
      throw new Error('This invite code is invalid.');
    }

    const now = Date.now();
    await updateDoc(doc(db, 'lists', listId), {
      memberIds: arrayUnion(user.uid),
      [`members.${user.uid}`]: {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        joinedAt: Timestamp.fromMillis(now),
      },
    });

    return listId;
  },

  subscribeItems(listId, onUpdate, onError): Unsubscribe {
    const db = getFirestoreDb();
    const q = query(
      collection(db, 'lists', listId, 'items'),
      orderBy('addedAt', 'desc')
    );

    return onSnapshot(
      q,
      (snap) => {
        const items: GroceryItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            quantity: String(data.quantity || ''),
            category: (data.category as CategoryId) || 'other',
            checked: Boolean(data.checked),
            addedByUid: String(data.addedByUid || ''),
            addedByName: String(data.addedByName || 'Someone'),
            addedAt: toMillis(data.addedAt),
            checkedByUid: (data.checkedByUid as string | null) ?? null,
            checkedByName: (data.checkedByName as string | null) ?? null,
            checkedAt: data.checkedAt ? toMillis(data.checkedAt) : null,
            updatedAt: toMillis(data.updatedAt),
          };
        });
        onUpdate(items);
      },
      (err) => onError(err)
    );
  },

  subscribeAuditHistory(listId, onUpdate, onError): Unsubscribe {
    const db = getFirestoreDb();
    const cutoff = Timestamp.fromMillis(Date.now() - SEVEN_DAYS_MS);
    const q = query(
      collection(db, 'lists', listId, 'auditEvents'),
      where('createdAt', '>=', cutoff),
      orderBy('createdAt', 'desc'),
      limit(250)
    );

    return onSnapshot(
      q,
      (snap) => {
        const minAllowed = Date.now() - SEVEN_DAYS_MS;
        const events: AuditEvent[] = snap.docs
          .map((d) => {
            const data = d.data();
            const createdAt = toMillis(data.createdAt);
            return {
              id: d.id,
              itemId: String(data.itemId || ''),
              itemName: String(data.itemName || ''),
              action: (data.action as AuditAction) || 'added',
              details: data.details ? String(data.details) : undefined,
              actorId: String(data.actorId || ''),
              actorName: String(data.actorName || 'Someone'),
              actorPhotoURL: (data.actorPhotoURL as string | null) ?? null,
              createdAt,
              expiresAt: toMillis(data.expiresAt, createdAt + SEVEN_DAYS_MS),
            };
          })
          .filter((ev) => ev.createdAt >= minAllowed);

        onUpdate(events);
      },
      (err) => onError(err)
    );
  },

  async addItem(listId, user, input): Promise<void> {
    const db = getFirestoreDb();
    const name = input.name.trim();
    if (!name) return;

    const quantity = (input.quantity || '').trim();
    const category = input.category || guessCategory(name);
    const now = Date.now();

    const itemRef = doc(collection(db, 'lists', listId, 'items'));
    const auditRef = doc(collection(db, 'lists', listId, 'auditEvents'));

    const batch = writeBatch(db);
    batch.set(itemRef, {
      name,
      quantity,
      category,
      checked: false,
      addedByUid: user.uid,
      addedByName: user.displayName,
      addedAt: Timestamp.fromMillis(now),
      checkedByUid: null,
      checkedByName: null,
      checkedAt: null,
      updatedAt: Timestamp.fromMillis(now),
    });

    batch.set(
      auditRef,
      buildAuditDoc(itemRef.id, name, 'added', user, quantity ? `Qty: ${quantity}` : undefined)
    );

    await batch.commit();
  },

  async toggleItemChecked(listId, user, item): Promise<void> {
    const db = getFirestoreDb();
    const nextChecked = !item.checked;
    const now = Date.now();

    const itemRef = doc(db, 'lists', listId, 'items', item.id);
    const auditRef = doc(collection(db, 'lists', listId, 'auditEvents'));

    const batch = writeBatch(db);
    batch.update(itemRef, {
      checked: nextChecked,
      checkedByUid: nextChecked ? user.uid : null,
      checkedByName: nextChecked ? user.displayName : null,
      checkedAt: nextChecked ? Timestamp.fromMillis(now) : null,
      updatedAt: Timestamp.fromMillis(now),
    });

    batch.set(
      auditRef,
      buildAuditDoc(item.id, item.name, nextChecked ? 'checked' : 'unchecked', user)
    );

    await batch.commit();
  },

  async updateItem(listId, user, item, updates): Promise<void> {
    const db = getFirestoreDb();
    const nextName = updates.name.trim();
    if (!nextName) return;
    const nextQty = updates.quantity.trim();
    const now = Date.now();

    const itemRef = doc(db, 'lists', listId, 'items', item.id);
    const auditRef = doc(collection(db, 'lists', listId, 'auditEvents'));

    const changes: string[] = [];
    if (nextName !== item.name) changes.push(`renamed from "${item.name}"`);
    if (nextQty !== item.quantity) changes.push(nextQty ? `qty: ${nextQty}` : 'cleared qty');
    if (updates.category !== item.category) changes.push(`aisle: ${updates.category}`);

    const batch = writeBatch(db);
    batch.update(itemRef, {
      name: nextName,
      quantity: nextQty,
      category: updates.category,
      updatedAt: Timestamp.fromMillis(now),
    });

    batch.set(
      auditRef,
      buildAuditDoc(item.id, nextName, 'edited', user, changes.join(', ') || undefined)
    );

    await batch.commit();
  },

  async deleteItem(listId, user, item): Promise<void> {
    const db = getFirestoreDb();
    const itemRef = doc(db, 'lists', listId, 'items', item.id);
    const auditRef = doc(collection(db, 'lists', listId, 'auditEvents'));

    const batch = writeBatch(db);
    batch.delete(itemRef);
    batch.set(auditRef, buildAuditDoc(item.id, item.name, 'removed', user));
    await batch.commit();
  },

  async clearCheckedItems(listId, user, checkedItems): Promise<void> {
    if (checkedItems.length === 0) return;
    const db = getFirestoreDb();
    // Firestore batch limit is 500 ops; each item takes 2 ops (delete + audit)
    const chunkSize = 200;
    for (let i = 0; i < checkedItems.length; i += chunkSize) {
      const slice = checkedItems.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of slice) {
        batch.delete(doc(db, 'lists', listId, 'items', item.id));
        const auditRef = doc(collection(db, 'lists', listId, 'auditEvents'));
        batch.set(
          auditRef,
          buildAuditDoc(item.id, item.name, 'removed', user, 'cleared checked items')
        );
      }
      await batch.commit();
    }
  },
};
