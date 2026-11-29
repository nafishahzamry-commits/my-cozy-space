// Browser notifications — only used when supported AND the user has granted permission.
export const notifSupported = () => typeof window !== 'undefined' && 'Notification' in window;
export const notifGranted = () => notifSupported() && Notification.permission === 'granted';

export async function askNotif() {
  if (!notifSupported()) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

export function notify(title, body) {
  if (!notifGranted()) return false;
  try {
    const opts = { body, icon: './icon-192.png', badge: './icon-192.png' };
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.ready.then((r) => r.showNotification(title, opts)).catch(() => new Notification(title, opts));
    } else new Notification(title, opts);
    return true;
  } catch { return false; }
}
