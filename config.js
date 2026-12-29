// Public browser configuration only. Never put Stripe or admin secrets here.
// See backend/README.md before changing mode to 'google'.
window.STREAK_CONFIG = {
  mode: 'preview',
  firebase: null,
  // Sync between devices for preview profiles: { project: 'firebase-project-id' }. See backend/README.md.
  sync: { project: 'planner-d2c2b' },
};
