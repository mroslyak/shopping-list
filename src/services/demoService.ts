import {
  AppUser,
  AuditAction,
  AuditEvent,
  DEFAULT_STORES,
  GroceryItem,
  GroceryList,
  ListMember,
} from '../types';
import { guessCategory } from '../utils/categories';
import { DAY_MS, generateInviteCode, SEVEN_DAYS_MS } from '../utils/time';
import { GroceryDataService, Unsubscribe } from './dataService';

const STORAGE_KEY = 'family-cart-demo-state-v2';

export const DEMO_PERSONAS: AppUser[] = [
  {
    uid: 'demo-user-1',
    displayName: 'You (Demo)',
    email: 'you@family.demo',
    photoURL: null,
  },
  {
    uid: 'demo-user-2',
    displayName: 'Sarah',
    email: 'sarah@family.demo',
    photoURL: null,
  },
  {
    uid: 'demo-user-3',
    displayName: 'Alex',
    email: 'alex@family.demo',
    photoURL: null,
  },
];

interface DemoState {
  lists: GroceryList[];
  itemsByList: Record<string, GroceryItem[]>;
  auditByList: Record<string, AuditEvent[]>;
}

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createSeedState(): DemoState {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;

  const members: Record<string, ListMember> = {};
  for (const p of DEMO_PERSONAS) {
    members[p.uid] = { ...p, joinedAt: now - 5 * DAY_MS };
  }

  const listId = 'demo-list-family';
  const list: GroceryList = {
    id: listId,
    name: 'Family Groceries',
    inviteCode: 'FAM247',
    ownerId: DEMO_PERSONAS[0].uid,
    memberIds: DEMO_PERSONAS.map((p) => p.uid),
    members,
    stores: [...DEFAULT_STORES],
    autoExpireDays: 7,
    createdAt: now - 5 * DAY_MS,
  };

  const items: GroceryItem[] = [
    {
      id: 'item-1',
      name: 'Honeycrisp Apples',
      quantity: '6',
      category: 'produce',
      store: "Trader Joe's",
      checked: false,
      addedByUid: DEMO_PERSONAS[1].uid,
      addedByName: DEMO_PERSONAS[1].displayName,
      addedAt: now - 3 * hr,
      checkedByUid: null,
      checkedByName: null,
      checkedAt: null,
      expiresAt: now + 6 * DAY_MS,
      updatedAt: now - 3 * hr,
    },
    {
      id: 'item-2',
      name: 'Organic Whole Milk',
      quantity: '2 gal',
      category: 'dairy',
      store: 'Costco',
      checked: false,
      addedByUid: DEMO_PERSONAS[0].uid,
      addedByName: DEMO_PERSONAS[0].displayName,
      addedAt: now - 2 * hr,
      checkedByUid: null,
      checkedByName: null,
      checkedAt: null,
      expiresAt: now + 18 * hr,
      updatedAt: now - 2 * hr,
    },
    {
      id: 'item-3',
      name: 'Sourdough Loaf',
      quantity: '1',
      category: 'bakery',
      store: 'Whole Foods',
      checked: false,
      addedByUid: DEMO_PERSONAS[2].uid,
      addedByName: DEMO_PERSONAS[2].displayName,
      addedAt: now - 45 * min,
      checkedByUid: null,
      checkedByName: null,
      checkedAt: null,
      expiresAt: null,
      updatedAt: now - 45 * min,
    },
    {
      id: 'item-4',
      name: 'Avocados',
      quantity: '3 ripe',
      category: 'produce',
      store: "Trader Joe's",
      checked: true,
      addedByUid: DEMO_PERSONAS[1].uid,
      addedByName: DEMO_PERSONAS[1].displayName,
      addedAt: now - DAY_MS - 2 * hr,
      checkedByUid: DEMO_PERSONAS[2].uid,
      checkedByName: DEMO_PERSONAS[2].displayName,
      checkedAt: now - 18 * min,
      expiresAt: now + 5 * DAY_MS,
      updatedAt: now - 18 * min,
    },
    {
      id: 'item-5',
      name: 'Paper Towels',
      quantity: '12-pack',
      category: 'household',
      store: 'Costco',
      checked: false,
      addedByUid: DEMO_PERSONAS[0].uid,
      addedByName: DEMO_PERSONAS[0].displayName,
      addedAt: now - 5 * hr,
      checkedByUid: null,
      checkedByName: null,
      checkedAt: null,
      expiresAt: null,
      updatedAt: now - 5 * hr,
    },
  ];

  const makeAudit = (
    id: string,
    itemId: string,
    itemName: string,
    action: AuditAction,
    actor: AppUser,
    createdAt: number,
    details?: string
  ): AuditEvent => ({
    id,
    itemId,
    itemName,
    action,
    details,
    actorId: actor.uid,
    actorName: actor.displayName,
    actorPhotoURL: actor.photoURL,
    createdAt,
    expiresAt: createdAt + SEVEN_DAYS_MS,
  });

  const auditEvents: AuditEvent[] = [
    makeAudit('ev-1', 'item-4', 'Avocados', 'checked', DEMO_PERSONAS[2], now - 18 * min, "Store: Trader Joe's"),
    makeAudit('ev-2', 'item-3', 'Sourdough Loaf', 'added', DEMO_PERSONAS[2], now - 45 * min, 'Qty: 1 · Store: Whole Foods'),
    makeAudit('ev-3', 'item-2', 'Organic Whole Milk', 'added', DEMO_PERSONAS[0], now - 2 * hr, 'Qty: 2 gal · Store: Costco · Expires in 1d'),
    makeAudit('ev-4', 'item-1', 'Honeycrisp Apples', 'added', DEMO_PERSONAS[1], now - 3 * hr, "Qty: 6 · Store: Trader Joe's · Expires in 7d"),
    makeAudit('ev-5', 'item-5', 'Paper Towels', 'added', DEMO_PERSONAS[0], now - 5 * hr, 'Qty: 12-pack · Store: Costco'),
    makeAudit('ev-6', 'item-4', 'Avocados', 'added', DEMO_PERSONAS[1], now - DAY_MS - 2 * hr, "Qty: 3 ripe · Store: Trader Joe's"),
  ];

  return {
    lists: [list],
    itemsByList: { [listId]: items },
    auditByList: { [listId]: auditEvents },
  };
}

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoState;
    }
  } catch {
    // fallback to seed
  }
  const seeded = createSeedState();
  saveState(seeded);
  return seeded;
}

function saveState(state: DemoState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota issues in private browsing
  }
  notify();
}

function pushAudit(
  state: DemoState,
  listId: string,
  itemId: string,
  itemName: string,
  action: AuditAction,
  user: AppUser,
  details?: string
) {
  const now = Date.now();
  const minAllowed = now - SEVEN_DAYS_MS;
  const existing = (state.auditByList[listId] || []).filter((e) => e.createdAt >= minAllowed);
  const event: AuditEvent = {
    id: makeId('ev'),
    itemId,
    itemName,
    action,
    details,
    actorId: user.uid,
    actorName: user.displayName,
    actorPhotoURL: user.photoURL,
    createdAt: now,
    expiresAt: now + SEVEN_DAYS_MS,
  };
  state.auditByList[listId] = [event, ...existing];
}

export const demoService: GroceryDataService = {
  mode: 'demo',

  subscribeLists(user, onUpdate): Unsubscribe {
    const emit = () => {
      const state = loadState();
      const lists = state.lists.filter((l) => l.memberIds.includes(user.uid));
      onUpdate(lists);
    };
    emit();
    listeners.add(emit);
    return () => listeners.delete(emit);
  },

  async createList(user, name): Promise<GroceryList> {
    const state = loadState();
    const now = Date.now();
    const list: GroceryList = {
      id: makeId('list'),
      name: name.trim() || 'New List',
      inviteCode: generateInviteCode(),
      ownerId: user.uid,
      memberIds: DEMO_PERSONAS.map((p) => p.uid),
      members: DEMO_PERSONAS.reduce(
        (acc, p) => {
          acc[p.uid] = { ...p, joinedAt: now };
          return acc;
        },
        {} as Record<string, ListMember>
      ),
      stores: [...DEFAULT_STORES],
      autoExpireDays: null,
      createdAt: now,
    };
    state.lists.push(list);
    state.itemsByList[list.id] = [];
    state.auditByList[list.id] = [];
    saveState(state);
    return list;
  },

  async joinListByCode(user, inviteCode): Promise<string> {
    const state = loadState();
    const normalized = inviteCode.trim().toUpperCase();
    const found = state.lists.find((l) => l.inviteCode === normalized);
    if (!found) {
      throw new Error('Demo invite code not found. Try FAM247.');
    }
    if (!found.memberIds.includes(user.uid)) {
      found.memberIds.push(user.uid);
      found.members[user.uid] = { ...user, joinedAt: Date.now() };
      saveState(state);
    }
    return found.id;
  },

  async updateListSettings(listId, settings): Promise<void> {
    const state = loadState();
    state.lists = state.lists.map((l) => {
      if (l.id !== listId) return l;
      return {
        ...l,
        stores: settings.stores !== undefined ? settings.stores : l.stores,
        autoExpireDays:
          settings.autoExpireDays !== undefined ? settings.autoExpireDays : l.autoExpireDays,
      };
    });
    saveState(state);
  },

  subscribeItems(listId, onUpdate): Unsubscribe {
    const emit = () => {
      const state = loadState();
      const now = Date.now();
      const active = (state.itemsByList[listId] || []).filter(
        (it) => it.expiresAt === null || it.expiresAt > now
      );
      onUpdate(active);
    };
    emit();
    listeners.add(emit);
    return () => listeners.delete(emit);
  },

  subscribeAuditHistory(listId, onUpdate): Unsubscribe {
    const emit = () => {
      const state = loadState();
      const cutoff = Date.now() - SEVEN_DAYS_MS;
      const events = (state.auditByList[listId] || [])
        .filter((e) => e.createdAt >= cutoff)
        .sort((a, b) => b.createdAt - a.createdAt);
      onUpdate(events);
    };
    emit();
    listeners.add(emit);
    return () => listeners.delete(emit);
  },

  async addItem(listId, user, input): Promise<void> {
    const name = input.name.trim();
    if (!name) return;
    const state = loadState();
    const now = Date.now();
    const quantity = (input.quantity || '').trim();
    const store = (input.store || '').trim();
    const expireInDays =
      input.expireInDays && input.expireInDays > 0 ? input.expireInDays : null;

    const item: GroceryItem = {
      id: makeId('item'),
      name,
      quantity,
      category: input.category || guessCategory(name),
      store,
      checked: false,
      addedByUid: user.uid,
      addedByName: user.displayName,
      addedAt: now,
      checkedByUid: null,
      checkedByName: null,
      checkedAt: null,
      expiresAt: expireInDays ? now + expireInDays * DAY_MS : null,
      updatedAt: now,
    };

    const details: string[] = [];
    if (quantity) details.push(`Qty: ${quantity}`);
    if (store) details.push(`Store: ${store}`);
    if (expireInDays) details.push(`Expires in ${expireInDays}d`);

    state.itemsByList[listId] = [item, ...(state.itemsByList[listId] || [])];
    pushAudit(state, listId, item.id, item.name, 'added', user, details.join(' · ') || undefined);
    saveState(state);
  },

  async toggleItemChecked(listId, user, item): Promise<void> {
    const state = loadState();
    const now = Date.now();
    const nextChecked = !item.checked;
    state.itemsByList[listId] = (state.itemsByList[listId] || []).map((it) =>
      it.id === item.id
        ? {
            ...it,
            checked: nextChecked,
            checkedByUid: nextChecked ? user.uid : null,
            checkedByName: nextChecked ? user.displayName : null,
            checkedAt: nextChecked ? now : null,
            updatedAt: now,
          }
        : it
    );
    pushAudit(
      state,
      listId,
      item.id,
      item.name,
      nextChecked ? 'checked' : 'unchecked',
      user,
      item.store ? `Store: ${item.store}` : undefined
    );
    saveState(state);
  },

  async updateItem(listId, user, item, updates): Promise<void> {
    const nextName = updates.name.trim();
    if (!nextName) return;
    const nextQty = updates.quantity.trim();
    const nextStore = updates.store.trim();
    const state = loadState();
    const now = Date.now();

    const changes: string[] = [];
    if (nextName !== item.name) changes.push(`renamed from "${item.name}"`);
    if (nextQty !== item.quantity) changes.push(nextQty ? `qty: ${nextQty}` : 'cleared qty');
    if (nextStore !== item.store) changes.push(nextStore ? `store: ${nextStore}` : 'any store');
    if (updates.category !== item.category) changes.push(`aisle: ${updates.category}`);
    if (updates.expiresAt !== item.expiresAt) {
      changes.push(updates.expiresAt ? 'updated expiration' : 'expiration off');
    }

    state.itemsByList[listId] = (state.itemsByList[listId] || []).map((it) =>
      it.id === item.id
        ? {
            ...it,
            name: nextName,
            quantity: nextQty,
            category: updates.category,
            store: nextStore,
            expiresAt: updates.expiresAt,
            updatedAt: now,
          }
        : it
    );
    pushAudit(state, listId, item.id, nextName, 'edited', user, changes.join(', ') || undefined);
    saveState(state);
  },

  async deleteItem(listId, user, item): Promise<void> {
    const state = loadState();
    state.itemsByList[listId] = (state.itemsByList[listId] || []).filter((it) => it.id !== item.id);
    pushAudit(state, listId, item.id, item.name, 'removed', user);
    saveState(state);
  },

  async clearCheckedItems(listId, user, checkedItems): Promise<void> {
    if (checkedItems.length === 0) return;
    const state = loadState();
    const ids = new Set(checkedItems.map((c) => c.id));
    state.itemsByList[listId] = (state.itemsByList[listId] || []).filter((it) => !ids.has(it.id));
    for (const item of checkedItems) {
      pushAudit(state, listId, item.id, item.name, 'removed', user, 'cleared checked items');
    }
    saveState(state);
  },
};
