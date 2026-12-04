export type NotificationType = "resume-created" | "resume-draft";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  desc: string;
  createdAt: string;
}

interface NotificationState {
  items: AppNotification[];
  unread: number;
}

const EMPTY: NotificationState = { items: [], unread: 0 };
const NOTIFICATION_EVENT = "jobsynk:notifications-updated";

function notificationKey(userId: string) {
  return `jobsynk.notifications.v2:${userId}`;
}

export function getNotificationState(userId: string | undefined): NotificationState {
  if (!userId) return EMPTY;
  try {
    const raw = localStorage.getItem(notificationKey(userId));
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed?.items) && Number.isInteger(parsed.unread)) return parsed;
  } catch {
    // The browser may block local storage.
  }
  return EMPTY;
}

function saveNotificationState(userId: string, state: NotificationState) {
  try {
    localStorage.setItem(notificationKey(userId), JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(NOTIFICATION_EVENT));
  } catch {
    // The browser may block local storage.
  }
}

export function markNotificationsRead(userId: string | undefined) {
  if (userId) saveNotificationState(userId, { ...getNotificationState(userId), unread: 0 });
}

export function clearNotifications(userId: string | undefined) {
  if (userId) saveNotificationState(userId, EMPTY);
}

export function addResumeCreatedNotification(userId: string | undefined, kind: "blank" | "complete") {
  if (!userId) return;
  const type = kind === "blank" ? "resume-draft" : "resume-created";
  const message = kind === "blank"
    ? { title: "Resume draft created", desc: "Continue where you left off and complete your resume." }
    : { title: "Resume created", desc: "Your resume has been created successfully." };
  const current = getNotificationState(userId);
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const next: AppNotification = { ...message, type, id, createdAt: new Date().toISOString() };
  saveNotificationState(userId, {
    items: [next, ...current.items].slice(0, 20),
    unread: Math.min(20, current.unread + 1),
  });
}

export const notificationEvents = { updated: NOTIFICATION_EVENT };
