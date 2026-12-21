import { initializeApp } from 'firebase/app';
import * as Auth from 'firebase/auth';
import * as Firestore from 'firebase/firestore';
import * as Functions from 'firebase/functions';
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
window.StreakSDK = [{ initializeApp }, Auth, Firestore, Functions];
if (NATIVE_BUILD) {
  const native = registerPlugin('StreakNative');
  window.StreakNative = native;
  const alerts = LocalNotifications;
  let tail = Promise.resolve(),
    previous = '';
  const enqueue = (fn) => (tail = tail.catch(() => {}).then(fn));
  window.StreakAlerts = {
    async enable() {
      const access = await alerts.requestPermissions();
      previous = '';
      return access.display === 'granted';
    },
    async permitted() {
      return (await alerts.checkPermissions()).display === 'granted';
    },
    async test() {
      await alerts.schedule({
        notifications: [
          {
            id: 98,
            title: 'Streak',
            body: 'Your workout alerts are ready.',
            schedule: { at: new Date(Date.now() + 1800) },
          },
        ],
      });
    },
    clear() {
      previous = '';
      return enqueue(async () => {
        const pending = await alerts.getPending();
        if (pending.notifications.length)
          await alerts.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
        await alerts.removeAllDeliveredNotifications();
      });
    },
    plan({ end, time, done, uid }) {
      const now = new Date();
      const stamp = JSON.stringify([uid, end, time, done, now.toDateString(), now.getTimezoneOffset()]);
      if (stamp === previous) return Promise.resolve();
      previous = stamp;
      return enqueue(async () => {
        const pending = await alerts.getPending();
        const notifications = pending.notifications.filter((n) => n.id !== 98).map(({ id }) => ({ id }));
        if (notifications.length) await alerts.cancel({ notifications });
        if (!(await this.permitted())) return;
        const next = [];
        if (end > Date.now())
          next.push({
            id: 99,
            title: 'Rest complete',
            body: 'Your rest timer has finished.',
            schedule: { at: new Date(end) },
          });
        if (time) {
          const [hour, minute] = time.split(':').map(Number);
          // Refresh a rolling schedule on every foreground day. Skip completed dates.
          for (let offset = 0; offset < 45; offset++) {
            const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, minute);
            if ((!offset && done) || at <= now) continue;
            next.push({
              id: 100 + offset,
              title: 'Workout reminder',
              body: 'Your workout is ready when you are.',
              schedule: { at },
            });
          }
        }
        if (next.length) await alerts.schedule({ notifications: next });
      }).catch((err) => {
        previous = '';
        throw err;
      });
    },
  };
}
