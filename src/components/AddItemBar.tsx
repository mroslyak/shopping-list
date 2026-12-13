import React, { useState } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { CategoryId, NewItemInput } from '../types';
import { CATEGORIES, CATEGORY_MAP, guessCategory } from '../utils/categories';

interface AddItemBarProps {
  onAdd: (input: NewItemInput) => Promise<void>;
}

export const AddItemBar: React.FC<AddItemBarProps> = ({ onAdd }) => {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [manualCategory, setManualCategory] = useState<CategoryId | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
      });
      setName('');
      setQuantity('');
      setManualCategory(null);
      setShowOptions(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="add-item-card" onSubmit={handleSubmit}>
      <div className="add-item-row">
        <input
          type="text"
          className="add-item-input"
          placeholder="Add item (e.g., Milk, Avocados, Eggs)..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          enterKeyHint="done"
          autoComplete="off"
        />

        <button
          type="button"
          className={`icon-square-btn ${showOptions ? 'active' : ''}`}
          onClick={() => setShowOptions((v) => !v)}
          aria-label="Quantity and aisle options"
          title="Quantity & aisle"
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

      {(showOptions || name.trim().length > 0) && (
        <div className="add-item-meta-bar">
          <span className="auto-cat-pill">
            {catMeta.emoji} {catMeta.label}
          </span>
          {!showOptions && (
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setShowOptions(true)}
            >
              + Add qty / change aisle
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

          <div className="category-chips">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip ${effectiveCategory === cat.id ? 'chip-active' : ''}`}
                onClick={() => setManualCategory(cat.id)}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
};
