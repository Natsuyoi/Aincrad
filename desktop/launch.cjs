/** Queue a desktop launch that arrives before Electron has loaded the workbench. */
function launchGate() {
  let ready = false, requested = false, win;
  function reveal() {
    if (!ready || !win || win.isDestroyed()) return;
    requested = false;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }
  return {
    second(_event, argv) {
      // Replaying the login command must never raise even a minimized window.
      if (argv.includes("--silent")) return;
      requested = true;
      reveal();
    },
    loaded(window) {
      win = window;
      ready = true;
      if (requested) reveal();
    },
  };
}
module.exports = { launchGate };
