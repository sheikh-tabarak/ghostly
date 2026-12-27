import { Timestamp, type FieldValue } from 'firebase/firestore';

export type AnyTimestamp = Timestamp | Date | string | FieldValue | null | undefined;

export function toDate(value: AnyTimestamp): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    try {
      return (value as Timestamp).toDate();
    } catch {
      return null;
    }
  }
  return null;
}

export function formatRelativeTime(value: AnyTimestamp): string {
  const date = toDate(value);
  if (!date) return '';

  const now = new Date();
  const diffSeconds = Math.max(0, Math.round((now.getTime() - date.getTime()) / 1000));
  if (diffSeconds < 45) return 'now';
  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24 && isSameDay(date, now)) return `${diffHours}h`;
  if (isYesterday(date, now)) return 'Yesterday';
  if (diffHours < 24 * 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatMessageTime(value: AnyTimestamp): string {
  const date = toDate(value);
  if (!date) return 'Sending…';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatDateSeparator(value: AnyTimestamp): string {
  const date = toDate(value);
  if (!date) return 'Today';
  const now = new Date();
  if (isSameDay(date, now)) return 'Today';
  if (isYesterday(date, now)) return 'Yesterday';
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isYesterday(date: Date, now: Date): boolean {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return isSameDay(date, yesterday);
}

export function isUserOnline(lastSeen: AnyTimestamp): boolean {
  const date = toDate(lastSeen);
  if (!date) return false;
  return Date.now() - date.getTime() < 2.5 * 60 * 1000;
}

export function formatLastSeen(lastSeen: AnyTimestamp): string {
  const date = toDate(lastSeen);
  if (!date) return '';
  if (isUserOnline(date)) return 'Active now';
  const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 60) return `Active ${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24 && isSameDay(date, new Date())) return `Active ${diffHours}h ago`;
  if (isYesterday(date, new Date())) return 'Active yesterday';
  return `Active ${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
}

const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-600',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-fuchsia-500 to-purple-600',
  'from-cyan-500 to-blue-600',
  'from-violet-500 to-fuchsia-600',
];

export function getAvatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

export function getInitials(name?: string): string {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AVATAR_PRESETS = [
  { id: 'preset:indigo', label: 'Indigo', gradient: 'from-indigo-500 to-violet-600', emoji: '👻' },
  { id: 'preset:aurora', label: 'Aurora', gradient: 'from-cyan-400 via-sky-500 to-indigo-600', emoji: '✨' },
  { id: 'preset:ember', label: 'Ember', gradient: 'from-amber-400 via-orange-500 to-rose-500', emoji: '🔥' },
  { id: 'preset:mint', label: 'Mint', gradient: 'from-emerald-400 to-teal-600', emoji: '⚡' },
  { id: 'preset:cosmic', label: 'Cosmic', gradient: 'from-fuchsia-500 via-purple-600 to-indigo-700', emoji: '🌙' },
  { id: 'preset:midnight', label: 'Midnight', gradient: 'from-slate-600 via-zinc-700 to-neutral-900', emoji: '🕶️' },
  { id: 'preset:peach', label: 'Peach', gradient: 'from-pink-400 via-rose-400 to-orange-400', emoji: '🎧' },
  { id: 'preset:cyber', label: 'Cyber', gradient: 'from-lime-400 via-emerald-500 to-cyan-600', emoji: '🤖' },
];

export function getAvatarPreset(avatar?: string) {
  if (!avatar || !avatar.startsWith('preset:')) return null;
  return AVATAR_PRESETS.find((p) => p.id === avatar) ?? null;
}

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '🔥', '😢'];

export const EMOJI_CATEGORIES = [
  {
    label: 'Frequently Used',
    emojis: ['😂', '❤️', '👍', '🔥', '✨', '😍', '🙏', '😭', '😊', '🎉', '👀', '💯', '😎', '🤔', '🤝', '👻'],
  },
  {
    label: 'Smileys',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '🙂', '😉', '😇', '🥰', '😘', '😋', '😜', '🤪', '🤨', '🧐', '🤓', '🥳', '😤', '😴', '🤯', '😱', '🤫'],
  },
  {
    label: 'Gestures & Vibes',
    emojis: ['👋', '✌️', '🤞', '👌', '👏', '🙌', '🫶', '💪', '🚀', '⚡', '🌙', '⭐', '💎', '🎧', '☕', '🍕'],
  },
];

let audioCtx: AudioContext | null = null;

export function playNotificationChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch {
    // Ignore audio errors (e.g., autoplay restrictions)
  }
}

export function getSoundPreference(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = window.localStorage.getItem('ghostly:sound');
  return stored === null ? true : stored === 'true';
}

export function setSoundPreference(enabled: boolean) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('ghostly:sound', String(enabled));
}
