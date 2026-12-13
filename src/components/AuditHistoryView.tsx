import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  PlusCircle,
  RotateCcw,
  Trash2,
  Pencil,
  Clock,
} from 'lucide-react';
import { AuditAction, AuditEvent, GroceryList } from '../types';
import {
  formatClockTime,
  formatDayHeading,
  formatRelativeTime,
  getInitials,
} from '../utils/time';

interface AuditHistoryViewProps {
  events: AuditEvent[];
  activeList: GroceryList | null;
}

const ACTION_META: Record<
  AuditAction,
  { label: string; verb: string; badgeClass: string; Icon: React.FC<{ size?: number }> }
> = {
  added: {
    label: 'Added',
    verb: 'added',
    badgeClass: 'badge-added',
    Icon: PlusCircle,
  },
  checked: {
    label: 'Checked off',
    verb: 'checked off',
    badgeClass: 'badge-checked',
    Icon: CheckCircle2,
  },
  unchecked: {
    label: 'Unchecked',
    verb: 'put back',
    badgeClass: 'badge-unchecked',
    Icon: RotateCcw,
  },
  edited: {
    label: 'Edited',
    verb: 'updated',
    badgeClass: 'badge-edited',
    Icon: Pencil,
  },
  removed: {
    label: 'Removed',
    verb: 'removed',
    badgeClass: 'badge-removed',
    Icon: Trash2,
  },
};

export const AuditHistoryView: React.FC<AuditHistoryViewProps> = ({
  events,
  activeList,
}) => {
  const [actionFilter, setActionFilter] = useState<'all' | AuditAction>('all');
  const [actorFilter, setActorFilter] = useState<string>('all');

  const actors = useMemo(() => {
    const map = new Map<string, string>();
    if (activeList) {
      Object.values(activeList.members).forEach((m) => map.set(m.uid, m.displayName));
    }
    events.forEach((e) => map.set(e.actorId, e.actorName));
    return Array.from(map.entries()).map(([uid, name]) => ({ uid, name }));
  }, [events, activeList]);

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      if (actionFilter !== 'all' && ev.action !== actionFilter) return false;
      if (actorFilter !== 'all' && ev.actorId !== actorFilter) return false;
      return true;
    });
  }, [events, actionFilter, actorFilter]);

  const groupedByDay = useMemo(() => {
    const groups: { heading: string; events: AuditEvent[] }[] = [];
    for (const ev of filtered) {
      const heading = formatDayHeading(ev.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.heading === heading) {
        last.events.push(ev);
      } else {
        groups.push({ heading, events: [ev] });
      }
    }
    return groups;
  }, [filtered]);

  return (
    <div className="audit-container">
      <div className="audit-header-banner">
        <div className="audit-banner-title">
          <Clock size={16} />
          <span>Last 7 Days Activity</span>
        </div>
        <span className="audit-banner-sub">Older entries expire automatically</span>
      </div>

      <div className="filter-row">
        {(['all', 'added', 'checked', 'unchecked', 'removed'] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            className={`chip ${actionFilter === filter ? 'chip-active' : ''}`}
            onClick={() => setActionFilter(filter)}
          >
            {filter === 'all' ? 'All' : ACTION_META[filter].label}
          </button>
        ))}
      </div>

      {actors.length > 1 && (
        <div className="filter-row filter-row-actors">
          <button
            type="button"
            className={`chip chip-sm ${actorFilter === 'all' ? 'chip-active' : ''}`}
            onClick={() => setActorFilter('all')}
          >
            Everyone
          </button>
          {actors.map((actor) => (
            <button
              key={actor.uid}
              type="button"
              className={`chip chip-sm ${actorFilter === actor.uid ? 'chip-active' : ''}`}
              onClick={() => setActorFilter(actor.uid)}
            >
              {actor.name}
            </button>
          ))}
        </div>
      )}

      {groupedByDay.length === 0 ? (
        <div className="empty-card">
          <div className="empty-emoji">📋</div>
          <p className="empty-title">No matching activity in the last 7 days</p>
          <p className="empty-sub">
            When anyone adds or checks off items, the history shows up here in real time.
          </p>
        </div>
      ) : (
        <div className="audit-days">
          {groupedByDay.map((group) => (
            <section key={group.heading} className="audit-day-section">
              <h2 className="aisle-heading">
                <span>{group.heading}</span>
                <span className="aisle-count">{group.events.length}</span>
              </h2>
              <div className="items-card">
                {group.events.map((ev) => {
                  const meta = ACTION_META[ev.action] || ACTION_META.added;
                  const Icon = meta.Icon;
                  return (
                    <div key={ev.id} className="audit-row">
                      <div className="audit-avatar">
                        {ev.actorPhotoURL ? (
                          <img src={ev.actorPhotoURL} alt={ev.actorName} className="avatar-img" />
                        ) : (
                          <span className="avatar-fallback">{getInitials(ev.actorName)}</span>
                        )}
                        <span className={`audit-badge-dot ${meta.badgeClass}`}>
                          <Icon size={11} />
                        </span>
                      </div>

                      <div className="audit-body">
                        <div className="audit-sentence">
                          <strong>{ev.actorName}</strong> {meta.verb}{' '}
                          <span className="audit-item-name">{ev.itemName}</span>
                        </div>
                        <div className="audit-meta">
                          <span>{formatClockTime(ev.createdAt)}</span>
                          <span>·</span>
                          <span>{formatRelativeTime(ev.createdAt)}</span>
                          {ev.details && (
                            <>
                              <span>·</span>
                              <span className="audit-details">{ev.details}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
