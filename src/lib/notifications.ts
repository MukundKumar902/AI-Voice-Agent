export type PermissionStateResult = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): PermissionStateResult {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

export async function requestDesktopNotificationPermission(): Promise<PermissionStateResult> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (window.Notification.permission === 'granted') return 'granted';
  if (window.Notification.permission === 'denied') return 'denied';
  try {
    const res = await window.Notification.requestPermission();
    return res;
  } catch {
    return window.Notification.permission;
  }
}

export function sendDesktopNotification(title: string, body: string, enabled: boolean): boolean {
  if (!enabled || typeof window === 'undefined' || !('Notification' in window)) return false;
  if (window.Notification.permission !== 'granted') return false;
  try {
    const n = new window.Notification(title, {
      body,
      tag: 'voice-ai-alert',
    });
    setTimeout(() => {
      try {
        n.close();
      } catch {}
    }, 6000);
    return true;
  } catch {
    return false;
  }
}
