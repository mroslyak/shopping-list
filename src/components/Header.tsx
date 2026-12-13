import React, { useState } from 'react';
import {
  ChevronDown,
  Users,
  WifiOff,
  LogOut,
  Plus,
  ShoppingCart,
  UserCheck,
} from 'lucide-react';
import { AppUser, GroceryList } from '../types';
import { DEMO_PERSONAS } from '../services/demoService';
import { getInitials } from '../utils/time';

interface HeaderProps {
  user: AppUser;
  mode: 'firebase' | 'demo';
  lists: GroceryList[];
  activeList: GroceryList | null;
  isOnline: boolean;
  onSelectList: (listId: string) => void;
  onOpenShareModal: () => void;
  onSignOut: () => void;
  onSwitchDemoUser?: (persona: AppUser) => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  mode,
  lists,
  activeList,
  isOnline,
  onSelectList,
  onOpenShareModal,
  onSignOut,
  onSwitchDemoUser,
}) => {
  const [showListMenu, setShowListMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const memberCount = activeList ? activeList.memberIds.length : 1;

  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-left">
          <div className="brand-badge" aria-hidden="true">
            <ShoppingCart size={18} />
          </div>

          <div className="dropdown-anchor">
            <button
              type="button"
              className="list-switcher-btn"
              onClick={() => {
                setShowListMenu((v) => !v);
                setShowUserMenu(false);
              }}
              aria-expanded={showListMenu}
            >
              <span className="list-switcher-name">
                {activeList ? activeList.name : 'My Lists'}
              </span>
              <ChevronDown size={16} />
            </button>

            {showListMenu && (
              <>
                <div className="menu-backdrop" onClick={() => setShowListMenu(false)} />
                <div className="dropdown-menu">
                  <div className="dropdown-label">Shared Lists</div>
                  {lists.map((list) => (
                    <button
                      key={list.id}
                      type="button"
                      className={`dropdown-item ${list.id === activeList?.id ? 'active' : ''}`}
                      onClick={() => {
                        onSelectList(list.id);
                        setShowListMenu(false);
                      }}
                    >
                      <span>{list.name}</span>
                      <span className="dropdown-meta">{list.memberIds.length}</span>
                    </button>
                  ))}
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item accent"
                    onClick={() => {
                      setShowListMenu(false);
                      onOpenShareModal();
                    }}
                  >
                    <Plus size={15} />
                    <span>New or Join List</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="header-right">
          {!isOnline && (
            <span className="offline-pill" title="Offline — changes will sync when back online">
              <WifiOff size={13} />
              <span>Offline</span>
            </span>
          )}

          {mode === 'demo' && <span className="demo-pill">Demo</span>}

          <button
            type="button"
            className="icon-pill-btn"
            onClick={onOpenShareModal}
            aria-label="Share list and manage family members"
          >
            <Users size={16} />
            <span>{memberCount}</span>
          </button>

          <div className="dropdown-anchor">
            <button
              type="button"
              className="avatar-btn"
              onClick={() => {
                setShowUserMenu((v) => !v);
                setShowListMenu(false);
              }}
              aria-label="Account menu"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="avatar-img" />
              ) : (
                <span className="avatar-fallback">{getInitials(user.displayName)}</span>
              )}
            </button>

            {showUserMenu && (
              <>
                <div className="menu-backdrop" onClick={() => setShowUserMenu(false)} />
                <div className="dropdown-menu dropdown-menu-right">
                  <div className="user-menu-profile">
                    <div className="user-menu-name">{user.displayName}</div>
                    <div className="user-menu-email">{user.email}</div>
                  </div>

                  {mode === 'demo' && onSwitchDemoUser && (
                    <>
                      <div className="dropdown-divider" />
                      <div className="dropdown-label">Act as Family Member</div>
                      {DEMO_PERSONAS.map((persona) => (
                        <button
                          key={persona.uid}
                          type="button"
                          className={`dropdown-item ${persona.uid === user.uid ? 'active' : ''}`}
                          onClick={() => {
                            onSwitchDemoUser(persona);
                            setShowUserMenu(false);
                          }}
                        >
                          <UserCheck size={14} />
                          <span>{persona.displayName}</span>
                        </button>
                      ))}
                    </>
                  )}

                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item danger"
                    onClick={() => {
                      setShowUserMenu(false);
                      onSignOut();
                    }}
                  >
                    <LogOut size={15} />
                    <span>{mode === 'demo' ? 'Exit Demo' : 'Sign Out'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
