import React, { useState } from 'react';
import { Check, Copy, Link as LinkIcon, Plus, UserPlus, Users, X } from 'lucide-react';
import { GroceryList } from '../types';
import { getInitials } from '../utils/time';

interface ShareListModalProps {
  activeList: GroceryList | null;
  onClose: () => void;
  onCreateList: (name: string) => Promise<void>;
  onJoinList: (code: string) => Promise<void>;
}

export const ShareListModal: React.FC<ShareListModalProps> = ({
  activeList,
  onClose,
  onCreateList,
  onJoinList,
}) => {
  const [tab, setTab] = useState<'share' | 'join' | 'create'>(activeList ? 'share' : 'create');
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [newListName, setNewListName] = useState('');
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

  const members = activeList ? Object.values(activeList.members) : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Family &amp; Lists</h2>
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
              <Users size={15} />
              <span>Share</span>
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
            <UserPlus size={15} />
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
            <Plus size={15} />
            <span>New List</span>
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
