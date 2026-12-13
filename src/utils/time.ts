export const DAY_MS = 24 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * DAY_MS;

export function formatRelativeTime(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'yesterday';
  return `${diffDays}d ago`;
}

export function formatTimeUntilExpiry(expiresAtMs: number, nowMs = Date.now()): string {
  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) return 'expired';
  const diffMin = Math.ceil(diffMs / (60 * 1000));
  if (diffMin < 60) return `in ${diffMin}m`;
  const diffHr = Math.ceil(diffMs / (60 * 60 * 1000));
  if (diffHr < 24) return `in ${diffHr}h`;
  const diffDays = Math.ceil(diffMs / DAY_MS);
  return `in ${diffDays}d`;
}

export function isExpiringSoon(expiresAtMs: number | null, nowMs = Date.now()): boolean {
  if (!expiresAtMs) return false;
  const remaining = expiresAtMs - nowMs;
  return remaining > 0 && remaining <= DAY_MS;
}

export function formatClockTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDayHeading(timestampMs: number, nowMs = Date.now()): string {
  const date = new Date(timestampMs);
  const now = new Date(nowMs);

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';

  return date.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function generateInviteCode(): string {
  // Unambiguous uppercase characters (no 0/O or 1/I/L)
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
