import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  List as ListIcon,
  Pencil,
  Settings2,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  CategoryId,
  EXPIRATION_PRESETS,
  GroceryItem,
  UpdateItemInput,
} from '../types';
import { CATEGORIES, CATEGORY_MAP } from '../utils/categories';
import {
  DAY_MS,
  formatRelativeTime,
  formatTimeUntilExpiry,
  isExpiringSoon,
} from '../utils/time';

export const STORE_FILTER_ALL = '__ALL__';
export const STORE_FILTER_UNASSIGNED = '__NONE__';

interface ShoppingListViewProps {
  items: GroceryItem[];
  stores: string[];
  selectedStore: string;
  onSelectStore: (store: string) => void;
  onOpenSettings: () => void;
  onToggleChecked: (item: GroceryItem) => Promise<void>;
  onUpdateItem: (item: GroceryItem, updates: UpdateItemInput) => Promise<void>;
  onDeleteItem: (item: GroceryItem) => Promise<void>;
  onClearChecked: (checkedItems: GroceryItem[]) => Promise<void>;
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  stores,
  selectedStore,
  onSelectStore,
  onOpenSettings,
  onToggleChecked,
  onUpdateItem,
  onDeleteItem,
  onClearChecked,
}) => {
  const [groupByAisle, setGroupByAisle] = useState(true);
  const [showChecked, setShowChecked] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [fadingOutIds, setFadingOutIds] = useState<Set<string>>(() => new Set());
  const fadeTimersRef = useRef<Map<string, number>>(new Map());

  const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editCat, setEditCat] = useState<CategoryId>('other');
  const [editStore, setEditStore] = useState('');
  const [editExpireMode, setEditExpireMode] = useState<'keep' | number | null>('keep');
  const [savingEdit, setSavingEdit] = useState(false);

  // Clean up any pending fade-out timers on unmount
  useEffect(() => {
    const timers = fadeTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const handleCheckboxClick = (item: GroceryItem) => {
    // Unchecking an already checked item happens immediately
    if (item.checked) {
      void onToggleChecked(item);
      return;
    }

    // If user taps again while fading out, cancel the check-off
    const existingTimer = fadeTimersRef.current.get(item.id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      fadeTimersRef.current.delete(item.id);
      setFadingOutIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      return;
    }

    // Show checked state and gently fade downward before moving to Checked off
    setFadingOutIds((prev) => new Set(prev).add(item.id));
    const timerId = window.setTimeout(() => {
      fadeTimersRef.current.delete(item.id);
      setFadingOutIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      void onToggleChecked(item);
    }, 1100);
    fadeTimersRef.current.set(item.id, timerId);
  };

  // Refresh clock every minute so auto-expired items vanish on time and countdowns stay fresh
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const liveItems = useMemo(
    () => items.filter((i) => i.expiresAt === null || i.expiresAt > nowMs),
    [items, nowMs]
  );

  // Combine configured stores with any store names present on existing items
  const allStoreNames = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const s of stores) {
      const trimmed = s.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        list.push(trimmed);
      }
    }
    for (const item of liveItems) {
      const trimmed = item.store.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        list.push(trimmed);
      }
    }
    return list;
  }, [stores, liveItems]);

  const activeCountsByStore = useMemo(() => {
    const counts = new Map<string, number>();
    let unassigned = 0;
    let total = 0;
    for (const item of liveItems) {
      if (item.checked) continue;
      total += 1;
      if (!item.store) {
        unassigned += 1;
      } else {
        counts.set(item.store, (counts.get(item.store) || 0) + 1);
      }
    }
    return { counts, unassigned, total };
  }, [liveItems]);

  const storeFilteredItems = useMemo(() => {
    if (selectedStore === STORE_FILTER_ALL) return liveItems;
    if (selectedStore === STORE_FILTER_UNASSIGNED) {
      return liveItems.filter((i) => !i.store);
    }
    return liveItems.filter((i) => i.store === selectedStore);
  }, [liveItems, selectedStore]);

  const activeItems = useMemo(
    () => storeFilteredItems.filter((i) => !i.checked).sort((a, b) => b.addedAt - a.addedAt),
    [storeFilteredItems]
  );

  const checkedItems = useMemo(
    () =>
      storeFilteredItems
        .filter((i) => i.checked)
        .sort((a, b) => (b.checkedAt ?? b.updatedAt) - (a.checkedAt ?? a.updatedAt)),
    [storeFilteredItems]
  );

  const groupedActive = useMemo(() => {
    const map = new Map<CategoryId, GroceryItem[]>();
    for (const item of activeItems) {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    }
    return CATEGORIES.filter((c) => map.has(c.id)).map((c) => ({
      category: c,
      items: map.get(c.id)!,
    }));
  }, [activeItems]);

  const openEditor = (item: GroceryItem) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditQty(item.quantity);
    setEditCat(item.category);
    setEditStore(item.store);
    setEditExpireMode(item.expiresAt ? 'keep' : null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      let nextExpiresAt: number | null = editingItem.expiresAt;
      if (editExpireMode === null) {
        nextExpiresAt = null;
      } else if (typeof editExpireMode === 'number') {
        nextExpiresAt = Date.now() + editExpireMode * DAY_MS;
      }

      await onUpdateItem(editingItem, {
        name: editName.trim(),
        quantity: editQty.trim(),
        category: editCat,
        store: editStore,
        expiresAt: nextExpiresAt,
      });
      setEditingItem(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const renderItemRow = (item: GroceryItem) => {
    const cat = CATEGORY_MAP[item.category] || CATEGORY_MAP.other;
    const expiringSoon = isExpiringSoon(item.expiresAt, nowMs);
    const isFadingOut = !item.checked && fadingOutIds.has(item.id);
    const visualChecked = item.checked || isFadingOut;

    return (
      <div
        key={item.id}
        className={`grocery-row ${item.checked ? 'is-checked' : ''} ${
          isFadingOut ? 'is-fading-down' : ''
        }`}
      >
        <button
          type="button"
          className={`checkbox-btn ${visualChecked ? 'checked' : ''}`}
          onClick={() => handleCheckboxClick(item)}
          aria-label={
            isFadingOut
              ? `Undo check off ${item.name}`
              : item.checked
              ? `Uncheck ${item.name}`
              : `Check off ${item.name}`
          }
        >
          {visualChecked && <Check size={16} strokeWidth={3} />}
        </button>

        <div className="grocery-row-body" onClick={() => openEditor(item)}>
          <div className="grocery-row-top">
            <span className="grocery-item-name">{item.name}</span>
            {item.quantity && <span className="qty-pill">{item.quantity}</span>}
            {item.store && (
              <span className="store-pill">
                <Store size={11} />
                {item.store}
              </span>
            )}
            {item.expiresAt && (
              <span className={`expire-pill ${expiringSoon ? 'expiring-soon' : ''}`}>
                <Clock size={11} />
                {formatTimeUntilExpiry(item.expiresAt, nowMs)}
              </span>
            )}
          </div>
          <div className="grocery-row-sub">
            {!groupByAisle && !item.checked && (
              <span className="inline-cat">
                {cat.emoji} {cat.label} ·{' '}
              </span>
            )}
            {item.checked && item.checkedByName ? (
              <span>
                Checked by <strong>{item.checkedByName}</strong> ·{' '}
                {formatRelativeTime(item.checkedAt ?? item.updatedAt, nowMs)}
              </span>
            ) : (
              <span>
                Added by <strong>{item.addedByName}</strong> ·{' '}
                {formatRelativeTime(item.addedAt, nowMs)}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="row-action-btn"
          onClick={() => openEditor(item)}
          aria-label={`Edit ${item.name}`}
        >
          <Pencil size={15} />
        </button>
      </div>
    );
  };

  return (
    <div className="list-container">
      {/* Store filter bar */}
      <div className="store-filter-bar" role="region" aria-label="Filter by store">
        <div className="store-filter-scroll">
          <button
            type="button"
            className={`chip ${selectedStore === STORE_FILTER_ALL ? 'chip-active' : ''}`}
            onClick={() => onSelectStore(STORE_FILTER_ALL)}
          >
            <span>All stores</span>
            {activeCountsByStore.total > 0 && (
              <span className="chip-count">{activeCountsByStore.total}</span>
            )}
          </button>

          {allStoreNames.map((store) => {
            const count = activeCountsByStore.counts.get(store) || 0;
            return (
              <button
                key={store}
                type="button"
                className={`chip ${selectedStore === store ? 'chip-active' : ''}`}
                onClick={() => onSelectStore(store)}
              >
                <Store size={13} />
                <span>{store}</span>
                {count > 0 && <span className="chip-count">{count}</span>}
              </button>
            );
          })}

          <button
            type="button"
            className={`chip ${selectedStore === STORE_FILTER_UNASSIGNED ? 'chip-active' : ''}`}
            onClick={() => onSelectStore(STORE_FILTER_UNASSIGNED)}
          >
            <span>Any</span>
            {activeCountsByStore.unassigned > 0 && (
              <span className="chip-count">{activeCountsByStore.unassigned}</span>
            )}
          </button>
        </div>

        <button
          type="button"
          className="store-settings-btn"
          onClick={onOpenSettings}
          title="Manage stores & auto-expire defaults"
          aria-label="Manage stores and auto-expire defaults"
        >
          <Settings2 size={16} />
        </button>
      </div>

      <div className="section-toolbar">
        <span className="section-count">
          {activeItems.length === 0
            ? selectedStore === STORE_FILTER_ALL
              ? 'All caught up!'
              : `No items to buy${selectedStore !== STORE_FILTER_UNASSIGNED ? ` at ${selectedStore}` : ''}`
            : `${activeItems.length} item${activeItems.length === 1 ? '' : 's'} to buy${
                selectedStore !== STORE_FILTER_ALL && selectedStore !== STORE_FILTER_UNASSIGNED
                  ? ` · ${selectedStore}`
                  : ''
              }`}
        </span>

        {activeItems.length > 0 && (
          <button
            type="button"
            className="toggle-view-btn"
            onClick={() => setGroupByAisle((v) => !v)}
          >
            {groupByAisle ? <ListIcon size={14} /> : <Layers size={14} />}
            <span>{groupByAisle ? 'Flat list' : 'By aisle'}</span>
          </button>
        )}
      </div>

      {activeItems.length === 0 ? (
        <div className="empty-card">
          <div className="empty-emoji">🛒</div>
          <p className="empty-title">
            {selectedStore === STORE_FILTER_ALL
              ? 'Your cart is clear'
              : 'Nothing left for this store'}
          </p>
          <p className="empty-sub">
            {selectedStore === STORE_FILTER_ALL
              ? 'Add an item above and everyone in your family sees it instantly.'
              : 'Add a new item above or switch back to All stores.'}
          </p>
        </div>
      ) : groupByAisle ? (
        <div className="aisle-groups">
          {groupedActive.map(({ category, items: groupItems }) => (
            <section key={category.id} className="aisle-section">
              <h2 className="aisle-heading">
                <span>
                  {category.emoji} {category.label}
                </span>
                <span className="aisle-count">{groupItems.length}</span>
              </h2>
              <div className="items-card">{groupItems.map(renderItemRow)}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="items-card">{activeItems.map(renderItemRow)}</div>
      )}

      {checkedItems.length > 0 && (
        <section className="checked-section">
          <div className="checked-header">
            <button
              type="button"
              className="checked-toggle-btn"
              onClick={() => setShowChecked((v) => !v)}
            >
              {showChecked ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <span>Checked off ({checkedItems.length})</span>
            </button>

            <button
              type="button"
              className="clear-checked-btn"
              onClick={() => onClearChecked(checkedItems)}
            >
              <Trash2 size={14} />
              <span>Clear checked</span>
            </button>
          </div>

          {showChecked && (
            <div className="items-card checked-card">{checkedItems.map(renderItemRow)}</div>
          )}
        </section>
      )}

      {editingItem && (
        <div className="modal-backdrop" onClick={() => setEditingItem(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Item</h2>
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setEditingItem(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="modal-form">
              <div className="form-group">
                <label htmlFor="edit-name">Item Name</label>
                <input
                  id="edit-name"
                  type="text"
                  className="text-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-qty">Quantity / Note</label>
                <input
                  id="edit-qty"
                  type="text"
                  className="text-input"
                  placeholder="e.g., 2 packs, organic"
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Store</label>
                <div className="category-chips">
                  {allStoreNames.map((store) => (
                    <button
                      key={store}
                      type="button"
                      className={`chip chip-sm ${editStore === store ? 'chip-active' : ''}`}
                      onClick={() => setEditStore(store)}
                    >
                      <Store size={12} />
                      <span>{store}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`chip chip-sm ${editStore === '' ? 'chip-active' : ''}`}
                    onClick={() => setEditStore('')}
                  >
                    Any
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Auto-expire</label>
                <div className="category-chips">
                  {editingItem.expiresAt && (
                    <button
                      type="button"
                      className={`chip chip-sm ${editExpireMode === 'keep' ? 'chip-active' : ''}`}
                      onClick={() => setEditExpireMode('keep')}
                    >
                      Keep ({formatTimeUntilExpiry(editingItem.expiresAt, nowMs)})
                    </button>
                  )}
                  {EXPIRATION_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className={`chip chip-sm ${editExpireMode === preset.days ? 'chip-active' : ''}`}
                      onClick={() => setEditExpireMode(preset.days)}
                    >
                      {preset.days ? `${preset.label} from now` : 'Never'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Aisle</label>
                <div className="category-chips">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={`chip chip-sm ${editCat === cat.id ? 'chip-active' : ''}`}
                      onClick={() => setEditCat(cat.id)}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  onClick={async () => {
                    await onDeleteItem(editingItem);
                    setEditingItem(null);
                  }}
                >
                  <Trash2 size={16} />
                  <span>Delete</span>
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
