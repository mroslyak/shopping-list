import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Link as LinkIcon,
  Plus,
  Settings2,
  Store,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { EXPIRATION_PRESETS, GroceryList, UpdateListSettingsInput } from '../types';
import { getInitials } from '../utils/time';

export type ShareModalTab = 'share' | 'settings' | 'join' | 'create';

interface ShareListModalProps {
  activeList: GroceryList | null;
  initialTab?: ShareModalTab;
  onClose: () => void;
  onCreateList: (name: string) => Promise<void>;
  onJoinList: (code: string) => Promise<void>;
  onUpdateSettings: (settings: UpdateListSettingsInput) => Promise<void>;
}

export const ShareListModal: React.FC<ShareListModalProps> = ({
  activeList,
  initialTab,
  onClose,
  onCreateList,
  onJoinList,
  onUpdateSettings,
}) => {
  const [tab, setTab] = useState<ShareModalTab>(
    initialTab ?? (activeList ? 'share' : 'create')
  );
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [newListName, setNewListName] = useState('');
  const [newStoreInput, setNewStoreInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inviteLink = activeList
    ? `${window.location.origin}${window.location.pathname}?join=${activeList.inviteCode}`
    : '';

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setError('Could not copy automatically — please copy the code manually.');
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onJoinList(joinCode);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not join list.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await onCreateList(newListName);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not create list.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    const trimmed = newStoreInput.trim();
    if (!trimmed) return;
    if (activeList.stores.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewStoreInput('');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onUpdateSettings({ stores: [...activeList.stores, trimmed] });
      setNewStoreInput('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save store.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveStore = async (storeName: string) => {
    if (!activeList) return;
    setBusy(true);
    setError(null);
    try {
      await onUpdateSettings({
        stores: activeList.stores.filter((s) => s !== storeName),
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not remove store.');
    } finally {
      setBusy(false);
    }
  };

  const handleSetDefaultExpire = async (days: number | null) => {
    if (!activeList) return;
    setBusy(true);
    setError(null);
    try {
      await onUpdateSettings({ autoExpireDays: days });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update expiration setting.');
    } finally {
      setBusy(false);
    }
  };

  const members = activeList ? Object.values(activeList.members) : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Family &amp; List Settings</h2>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="segmented-tabs">
          {activeList && (
            <button
              type="button"
              className={`seg-tab ${tab === 'share' ? 'active' : ''}`}
              onClick={() => {
                setTab('share');
                setError(null);
              }}
            >
              <Users size={14} />
              <span>Share</span>
            </button>
          )}
          {activeList && (
            <button
              type="button"
              className={`seg-tab ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => {
                setTab('settings');
                setError(null);
              }}
            >
              <Settings2 size={14} />
              <span>Settings</span>
            </button>
          )}
          <button
            type="button"
            className={`seg-tab ${tab === 'join' ? 'active' : ''}`}
            onClick={() => {
              setTab('join');
              setError(null);
            }}
          >
            <UserPlus size={14} />
            <span>Join</span>
          </button>
          <button
            type="button"
            className={`seg-tab ${tab === 'create' ? 'active' : ''}`}
            onClick={() => {
              setTab('create');
              setError(null);
            }}
          >
            <Plus size={14} />
            <span>New</span>
          </button>
        </div>

        {error && <div className="error-box">{error}</div>}

        {tab === 'share' && activeList && (
          <div className="modal-section">
            <p className="modal-hint">
              Send this invite link or 6-character code to family members so they can share{' '}
              <strong>{activeList.name}</strong>.
            </p>

            <div className="invite-code-box">
              <span className="invite-code-value">{activeList.inviteCode}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => copyText(activeList.inviteCode, 'code')}
              >
                {copied === 'code' ? <Check size={15} /> : <Copy size={15} />}
                <span>{copied === 'code' ? 'Copied' : 'Code'}</span>
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => copyText(inviteLink, 'link')}
            >
              {copied === 'link' ? <Check size={16} /> : <LinkIcon size={16} />}
              <span>{copied === 'link' ? 'Invite Link Copied!' : 'Copy Shareable Invite Link'}</span>
            </button>

            <div className="members-block">
              <div className="members-title">Members ({members.length})</div>
              <ul className="members-list">
                {members.map((m) => (
                  <li key={m.uid} className="member-item">
                    {m.photoURL ? (
                      <img src={m.photoURL} alt={m.displayName} className="avatar-img" />
                    ) : (
                      <span className="avatar-fallback">{getInitials(m.displayName)}</span>
                    )}
                    <div className="member-info">
                      <div className="member-name">{m.displayName}</div>
                      {m.email && <div className="member-email">{m.email}</div>}
                    </div>
                    {m.uid === activeList.ownerId && <span className="owner-tag">Owner</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'settings' && activeList && (
          <div className="modal-section">
            <div className="settings-card">
              <div className="settings-heading">
                <Clock size={15} />
                <span>Default Auto-Expire for New Items</span>
              </div>
              <p className="modal-hint">
                Automatically remove items after this many days (you can override per item when
                adding or editing).
              </p>
              <div className="category-chips">
                {EXPIRATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={`chip chip-sm ${
                      activeList.autoExpireDays === preset.days ? 'chip-active' : ''
                    }`}
                    disabled={busy}
                    onClick={() => handleSetDefaultExpire(preset.days)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-card">
              <div className="settings-heading">
                <Store size={15} />
                <span>Store Names ({activeList.stores.length})</span>
              </div>
              <p className="modal-hint">
                Tag items with a store (Costco, TJs, Whole Foods, or Any) so anyone can filter to
                just that store while shopping.
              </p>

              <div className="store-manage-chips">
                {activeList.stores.map((store) => (
                  <span key={store} className="removable-chip">
                    <Store size={12} />
                    <span>{store}</span>
                    <button
                      type="button"
                      className="removable-chip-x"
                      disabled={busy}
                      onClick={() => handleRemoveStore(store)}
                      aria-label={`Remove ${store}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                {activeList.stores.length === 0 && (
                  <span className="modal-hint">No stores configured yet.</span>
                )}
              </div>

              <form onSubmit={handleAddStore} className="inline-add-store">
                <input
                  type="text"
                  className="text-input text-input-sm"
                  placeholder="Add store name (e.g., Safeway, Aldi)..."
                  value={newStoreInput}
                  onChange={(e) => setNewStoreInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={!newStoreInput.trim() || busy}
                >
                  Add
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === 'join' && (
          <form onSubmit={handleJoin} className="modal-form">
            <p className="modal-hint">
              Enter the 6-character code shared by a family member to join their grocery list.
            </p>
            <div className="form-group">
              <label htmlFor="join-code">Invite Code</label>
              <input
                id="join-code"
                type="text"
                className="text-input code-input"
                placeholder="e.g., FAM247"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={10}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
              {busy ? 'Joining...' : 'Join Shared List'}
            </button>
          </form>
        )}

        {tab === 'create' && (
          <form onSubmit={handleCreate} className="modal-form">
            <p className="modal-hint">
              Create a new list (for example: &ldquo;Weekly Groceries&rdquo;, &ldquo;Costco&rdquo;,
              or &ldquo;Cabin Trip&rdquo;).
            </p>
            <div className="form-group">
              <label htmlFor="new-list-name">List Name</label>
              <input
                id="new-list-name"
                type="text"
                className="text-input"
                placeholder="Family Groceries"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
              {busy ? 'Creating...' : 'Create List'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
