'use strict';
const { Timestamp } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');

// Private provider states are reconciled into the one read-only membership used by the app.
function summary(sources, now = Date.now()) {
  const active = ['apple', 'stripe'].filter((k) => sources[k]?.plus && sources[k].until > now);
  active.sort((a, b) => sources[b].until - sources[a].until);
  const provider = active[0] || null;
  return {
    plus: !!provider,
    provider,
    until: Timestamp.fromMillis(provider ? sources[provider].until : 0),
    cancelAtEnd: !!provider && active.every((k) => sources[k].cancelAtEnd),
    needsPortal: sources.stripe?.needsPortal === true,
    appleActive: active.includes('apple'),
  };
}

async function readState(db, tx, uid) {
  const ref = db.doc('memberships/' + uid);
  const [deleting, data] = await Promise.all([tx.get(db.doc('deleting/' + uid)), tx.get(ref)]);
  if (deleting.exists) throw new HttpsError('failed-precondition', 'Account deletion in progress.');
  return data.data() || {};
}

function writeState(db, tx, uid, state) {
  const status = summary(state);
  tx.set(db.doc('memberships/' + uid), state);
  tx.set(db.doc('entitlements/' + uid), status);
  return status;
}
module.exports = { summary, readState, writeState };
