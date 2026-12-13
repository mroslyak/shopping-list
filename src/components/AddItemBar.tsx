import React, { useEffect, useState } from 'react';
import { Clock, Plus, SlidersHorizontal, Store } from 'lucide-react';
import { CategoryId, EXPIRATION_PRESETS, NewItemInput } from '../types';
import { CATEGORIES, CATEGORY_MAP, guessCategory } from '../utils/categories';

interface AddItemBarProps {
  stores: string[];
  defaultStore: string;
  defaultExpireDays: number | null;
  onAdd: (input: NewItemInput) => Promise<void>;
  onAddStore: (storeName: string) => Promise<void>;
}

export const AddItemBar: React.FC<AddItemBarProps> = ({
  stores,
  defaultStore,
  defaultExpireDays,
  onAdd,
  onAddStore,
}) => {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [manualCategory, setManualCategory] = useState<CategoryId | null>(null);
  const [selectedStore, setSelectedStore] = useState<string>(defaultStore);
  const [expireDays, setExpireDays] = useState<number | null>(defaultExpireDays);
  const [showOptions, setShowOptions] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [addingStore, setAddingStore] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Sync store with active store filter when user switches filter
  useEffect(() => {
    setSelectedStore(defaultStore);
  }, [defaultStore]);

  // Sync default expiration when list setting changes
  useEffect(() => {
    setExpireDays(defaultExpireDays);
  }, [defaultExpireDays]);

  const effectiveCategory = manualCategory ?? guessCategory(name);
  const catMeta = CATEGORY_MAP[effectiveCategory];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      await onAdd({
        name: trimmed,
        quantity: quantity.trim(),
        category: effectiveCategory,
        store: selectedStore,
        expireInDays: expireDays,
      });
      setName('');
      setQuantity('');
      setManualCategory(null);
      setShowOptions(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateStore = async () => {
    const trimmed = newStoreName.trim();
    if (!trimmed || addingStore) return;
    setAddingStore(true);
    try {
      await onAddStore(trimmed);
      setSelectedStore(trimmed);
      setNewStoreName('');
    } finally {
      setAddingStore(false);
    }
  };

  return (
    <form className="add-item-card" onSubmit={handleSubmit}>
      <div className="add-item-row">
        <input
          type="text"
          className="add-item-input"
          placeholder={
            selectedStore
              ? `Add item for ${selectedStore}...`
              : 'Add item (e.g., Milk, Avocados, Eggs)...'
          }
          value={name}
          onChange={(e) => setName(e.target.value)}
          enterKeyHint="done"
          autoComplete="off"
        />

        <button
          type="button"
          className={`icon-square-btn ${showOptions ? 'active' : ''}`}
          onClick={() => setShowOptions((v) => !v)}
          aria-label="Store, expiration, quantity and aisle options"
          title="Store, expiration & aisle"
        >
          <SlidersHorizontal size={18} />
        </button>

        <button
          type="submit"
          className="btn btn-primary add-submit-btn"
          disabled={!name.trim() || submitting}
          aria-label="Add grocery item"
        >
          <Plus size={20} />
        </button>
      </div>

      {(showOptions || name.trim().length > 0 || selectedStore || expireDays) && (
        <div className="add-item-meta-bar">
          <div className="meta-pills-wrap">
            {name.trim().length > 0 && (
              <span className="auto-cat-pill">
                {catMeta.emoji} {catMeta.label}
              </span>
            )}
            {selectedStore && (
              <span className="meta-store-pill">
                <Store size={12} />
                {selectedStore}
              </span>
            )}
            {expireDays && (
              <span className="meta-expire-pill">
                <Clock size={12} />
                Auto-expire {expireDays}d
              </span>
            )}
          </div>
          {!showOptions && (
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setShowOptions(true)}
            >
              Options
            </button>
          )}
        </div>
      )}

      {showOptions && (
        <div className="add-item-options">
          <div className="field-inline">
            <label htmlFor="item-qty" className="field-label">
              Qty / Note
            </label>
            <input
              id="item-qty"
              type="text"
              className="text-input"
              placeholder="e.g., 2 lbs, 1 gal, organic"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <div className="field-inline">
            <span className="field-label">Store</span>
            <div className="category-chips">
              <button
                type="button"
                className={`chip ${selectedStore === '' ? 'chip-active' : ''}`}
                onClick={() => setSelectedStore('')}
              >
                Any store
              </button>
              {stores.map((store) => (
                <button
                  key={store}
                  type="button"
                  className={`chip ${selectedStore === store ? 'chip-active' : ''}`}
                  onClick={() => setSelectedStore(store)}
                >
                  <Store size={13} />
                  <span>{store}</span>
                </button>
              ))}
            </div>
            <div className="inline-add-store">
              <input
                type="text"
                className="text-input text-input-sm"
                placeholder="Add another store (e.g., Aldi, Safeway)..."
                value={newStoreName}
                onChange={(e) => setNewStoreName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCreateStore();
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!newStoreName.trim() || addingStore}
                onClick={handleCreateStore}
              >
                + Store
              </button>
            </div>
          </div>

          <div className="field-inline">
            <span className="field-label">Auto-expire item</span>
            <div className="category-chips">
              {EXPIRATION_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={`chip chip-sm ${expireDays === preset.days ? 'chip-active' : ''}`}
                  onClick={() => setExpireDays(preset.days)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-inline">
            <span className="field-label">Aisle</span>
            <div className="category-chips">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`chip chip-sm ${effectiveCategory === cat.id ? 'chip-active' : ''}`}
                  onClick={() => setManualCategory(cat.id)}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
