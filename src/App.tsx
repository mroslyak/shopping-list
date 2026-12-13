import React, { useEffect, useMemo, useRef, useState } from 'react';
import { History, ShoppingBasket } from 'lucide-react';
import { AddItemBar } from './components/AddItemBar';
import { AuditHistoryView } from './components/AuditHistoryView';
import { AuthScreen } from './components/AuthScreen';
import { Header } from './components/Header';
import { InstallBanner } from './components/InstallBanner';
import { ShareListModal, ShareModalTab } from './components/ShareListModal';
import {
  ShoppingListView,
  STORE_FILTER_ALL,
  STORE_FILTER_UNASSIGNED,
} from './components/ShoppingListView';
import { DEMO_PERSONAS, demoService } from './services/demoService';
import {
  completeRedirectIfNeeded,
  isFirebaseConfigured,
  signOutFirebase,
  subscribeFirebaseAuth,
} from './services/firebase';
import { firestoreService } from './services/firestoreService';
import { AppUser, AuditEvent, GroceryItem, GroceryList } from './types';

const ACTIVE_LIST_STORAGE_KEY = 'family-cart-active-list-id';

function readInviteCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('join')?.trim().toUpperCase();
  return code || null;
}

function clearInviteCodeFromUrl() {
  const url = new URL(window.location.href);
  if (url.searchParams.has('join')) {
    url.searchParams.delete('join');
    window.history.replaceState({}, '', url.pathname + url.search);
  }
}

export const App: React.FC = () => {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [firebaseUser, setFirebaseUser] = useState<AppUser | null>(null);
  const [demoUser, setDemoUser] = useState<AppUser | null>(null);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() =>
    readInviteCodeFromUrl()
  );

  const [lists, setLists] = useState<GroceryList[]>([]);
  const [listsLoaded, setListsLoaded] = useState(false);
  const [activeListId, setActiveListId] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_LIST_STORAGE_KEY)
  );
  const [selectedStore, setSelectedStore] = useState<string>(STORE_FILTER_ALL);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [activeTab, setActiveTab] = useState<'list' | 'audit'>('list');
  const [shareModalTab, setShareModalTab] = useState<ShareModalTab | null>(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [toast, setToast] = useState<string | null>(null);

  const autoCreatedForUidRef = useRef<string | null>(null);

  const user = demoUser ?? firebaseUser;
  const service = demoUser ? demoService : firestoreService;

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Track online/offline status for grocery store banner
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Subscribe to Firebase Auth
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    completeRedirectIfNeeded();
    const unsub = subscribeFirebaseAuth((u) => {
      setFirebaseUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Handle ?join=CODE automatically once signed in
  useEffect(() => {
    if (!user || !pendingInviteCode) return;
    let cancelled = false;

    const code = pendingInviteCode;
    service
      .joinListByCode(user, code)
      .then((joinedListId) => {
        if (cancelled) return;
        setActiveListId(joinedListId);
        localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, joinedListId);
        showToast(`Joined shared list (${code})`);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        showToast(err instanceof Error ? err.message : 'Could not join invite code.');
      })
      .finally(() => {
        if (!cancelled) {
          setPendingInviteCode(null);
          clearInviteCodeFromUrl();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, pendingInviteCode, service]);

  // Subscribe to user's shared lists
  useEffect(() => {
    if (!user) {
      setLists([]);
      setListsLoaded(false);
      return;
    }

    const unsub = service.subscribeLists(
      user,
      (nextLists) => {
        setLists(nextLists);
        setListsLoaded(true);
      },
      (err) => {
        console.error('Lists subscription error:', err);
        showToast('Could not load lists. Check your connection.');
      }
    );

    return unsub;
  }, [user, service]);

  // Ensure a new user starts with a default "Family Groceries" list (unless joining an invite)
  useEffect(() => {
    if (!user || !listsLoaded || pendingInviteCode) return;
    if (lists.length > 0) {
      const stillValid = lists.some((l) => l.id === activeListId);
      if (!stillValid) {
        setActiveListId(lists[0].id);
        localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, lists[0].id);
      }
      return;
    }

    if (autoCreatedForUidRef.current === user.uid) return;
    autoCreatedForUidRef.current = user.uid;

    service
      .createList(user, 'Family Groceries')
      .then((created) => {
        setActiveListId(created.id);
        localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, created.id);
      })
      .catch((err) => {
        console.error('Failed to create initial list:', err);
        autoCreatedForUidRef.current = null;
      });
  }, [user, lists, listsLoaded, activeListId, pendingInviteCode, service]);

  const activeList = useMemo(
    () => lists.find((l) => l.id === activeListId) ?? lists[0] ?? null,
    [lists, activeListId]
  );

  // Reset store filter when switching lists
  useEffect(() => {
    setSelectedStore(STORE_FILTER_ALL);
  }, [activeList?.id]);

  // Subscribe to active list's items and 7-day audit log
  useEffect(() => {
    if (!activeList) {
      setItems([]);
      setAuditEvents([]);
      return;
    }

    const unsubItems = service.subscribeItems(
      activeList.id,
      setItems,
      (err) => {
        console.error('Items subscription error:', err);
        showToast('Sync error loading items.');
      }
    );

    const unsubAudit = service.subscribeAuditHistory(
      activeList.id,
      setAuditEvents,
      (err) => {
        console.error('Audit subscription error:', err);
      }
    );

    return () => {
      unsubItems();
      unsubAudit();
    };
  }, [activeList?.id, service]);

  const activeCount = useMemo(() => {
    const now = Date.now();
    return items.filter((i) => !i.checked && (i.expiresAt === null || i.expiresAt > now)).length;
  }, [items]);

  const defaultStoreForNewItem =
    selectedStore !== STORE_FILTER_ALL && selectedStore !== STORE_FILTER_UNASSIGNED
      ? selectedStore
      : '';

  const handleSelectList = (listId: string) => {
    setActiveListId(listId);
    localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, listId);
  };

  const handleSignOut = async () => {
    if (demoUser) {
      setDemoUser(null);
      return;
    }
    await signOutFirebase();
  };

  const handleAddStoreToList = async (storeName: string) => {
    if (!activeList) return;
    const trimmed = storeName.trim();
    if (!trimmed) return;
    if (activeList.stores.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return;
    await service.updateListSettings(activeList.id, {
      stores: [...activeList.stores, trimmed],
    });
    showToast(`Added store "${trimmed}"`);
  };

  if (!authReady) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading Family Cart...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onEnterDemo={() => setDemoUser(DEMO_PERSONAS[0])}
        pendingInviteCode={pendingInviteCode}
      />
    );
  }

  return (
    <div className="app-shell">
      <Header
        user={user}
        mode={service.mode}
        lists={lists}
        activeList={activeList}
        isOnline={isOnline}
        onSelectList={handleSelectList}
        onOpenShareModal={() => setShareModalTab('share')}
        onSignOut={handleSignOut}
        onSwitchDemoUser={demoUser ? (persona) => setDemoUser(persona) : undefined}
      />

      <main className="app-main">
        <InstallBanner />

        {activeTab === 'list' && activeList && (
          <>
            <AddItemBar
              stores={activeList.stores}
              defaultStore={defaultStoreForNewItem}
              defaultExpireDays={activeList.autoExpireDays}
              onAdd={async (input) => {
                await service.addItem(activeList.id, user, input);
              }}
              onAddStore={handleAddStoreToList}
            />

            <ShoppingListView
              items={items}
              stores={activeList.stores}
              selectedStore={selectedStore}
              onSelectStore={setSelectedStore}
              onOpenSettings={() => setShareModalTab('settings')}
              onToggleChecked={async (item) => {
                await service.toggleItemChecked(activeList.id, user, item);
              }}
              onUpdateItem={async (item, updates) => {
                await service.updateItem(activeList.id, user, item, updates);
                showToast('Item updated');
              }}
              onDeleteItem={async (item) => {
                await service.deleteItem(activeList.id, user, item);
                showToast(`Removed "${item.name}"`);
              }}
              onClearChecked={async (checked) => {
                await service.clearCheckedItems(activeList.id, user, checked);
                showToast(
                  `Cleared ${checked.length} checked item${checked.length === 1 ? '' : 's'}`
                );
              }}
            />
          </>
        )}

        {activeTab === 'audit' && (
          <AuditHistoryView events={auditEvents} activeList={activeList} />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className={`bottom-nav-btn ${activeTab === 'list' ? 'active' : ''}`}
          onClick={() => setActiveTab('list')}
        >
          <span className="nav-icon-wrap">
            <ShoppingBasket size={21} />
            {activeCount > 0 && <span className="nav-badge">{activeCount}</span>}
          </span>
          <span>Shopping List</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => setActiveTab('audit')}
        >
          <span className="nav-icon-wrap">
            <History size={21} />
          </span>
          <span>Activity (7d)</span>
        </button>
      </nav>

      {shareModalTab && (
        <ShareListModal
          activeList={activeList}
          initialTab={shareModalTab}
          onClose={() => setShareModalTab(null)}
          onCreateList={async (name) => {
            const created = await service.createList(user, name);
            handleSelectList(created.id);
            showToast(`Created "${created.name}"`);
          }}
          onJoinList={async (code) => {
            const joinedId = await service.joinListByCode(user, code);
            handleSelectList(joinedId);
            showToast('Joined shared list!');
          }}
          onUpdateSettings={async (settings) => {
            if (!activeList) return;
            await service.updateListSettings(activeList.id, settings);
            showToast('List settings saved');
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
