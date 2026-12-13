import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Layers,
  List as ListIcon,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { CategoryId, GroceryItem, UpdateItemInput } from '../types';
import { CATEGORIES, CATEGORY_MAP } from '../utils/categories';
import { formatRelativeTime } from '../utils/time';

interface ShoppingListViewProps {
  items: GroceryItem[];
  onToggleChecked: (item: GroceryItem) => Promise<void>;
  onUpdateItem: (item: GroceryItem, updates: UpdateItemInput) => Promise<void>;
  onDeleteItem: (item: GroceryItem) => Promise<void>;
  onClearChecked: (checkedItems: GroceryItem[]) => Promise<void>;
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  onToggleChecked,
  onUpdateItem,
  onDeleteItem,
  onClearChecked,
}) => {
  const [groupByAisle, setGroupByAisle] = useState(true);
  const [showChecked, setShowChecked] = useState(true);
  const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editCat, setEditCat] = useState<CategoryId>('other');
  const [savingEdit, setSavingEdit] = useState(false);

  const activeItems = useMemo(
    () => items.filter((i) => !i.checked).sort((a, b) => b.addedAt - a.addedAt),
    [items]
  );

  const checkedItems = useMemo(
    () =>
      items
        .filter((i) => i.checked)
        .sort((a, b) => (b.checkedAt ?? b.updatedAt) - (a.checkedAt ?? a.updatedAt)),
    [items]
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
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      await onUpdateItem(editingItem, {
        name: editName.trim(),
        quantity: editQty.trim(),
        category: editCat,
      });
      setEditingItem(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const renderItemRow = (item: GroceryItem) => {
    const cat = CATEGORY_MAP[item.category] || CATEGORY_MAP.other;
    return (
      <div key={item.id} className={`grocery-row ${item.checked ? 'is-checked' : ''}`}>
        <button
          type="button"
          className={`checkbox-btn ${item.checked ? 'checked' : ''}`}
          onClick={() => onToggleChecked(item)}
          aria-label={item.checked ? `Uncheck ${item.name}` : `Check off ${item.name}`}
        >
          {item.checked && <Check size={16} strokeWidth={3} />}
        </button>

        <div className="grocery-row-body" onClick={() => openEditor(item)}>
          <div className="grocery-row-top">
            <span className="grocery-item-name">{item.name}</span>
            {item.quantity && <span className="qty-pill">{item.quantity}</span>}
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
                {formatRelativeTime(item.checkedAt ?? item.updatedAt)}
              </span>
            ) : (
              <span>
                Added by <strong>{item.addedByName}</strong> · {formatRelativeTime(item.addedAt)}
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
      <div className="section-toolbar">
        <span className="section-count">
          {activeItems.length === 0
            ? 'All caught up!'
            : `${activeItems.length} item${activeItems.length === 1 ? '' : 's'} to buy`}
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
          <p className="empty-title">Your cart is clear</p>
          <p className="empty-sub">Add an item above and everyone in your family sees it instantly.</p>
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

          {showChecked && <div className="items-card checked-card">{checkedItems.map(renderItemRow)}</div>}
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
                <label>Aisle</label>
                <div className="category-chips">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={`chip ${editCat === cat.id ? 'chip-active' : ''}`}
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
