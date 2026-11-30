(() => {
  'use strict';
  // Independiente del shell: funciona si un recurso JS falla o no se inicializa.
  const loading = document.getElementById('mjAppLoading');
  const error = document.getElementById('mjAppError');
  const retry = document.getElementById('mjAppRetry');
  const fallback = document.getElementById('mjAppFallback');
  const deadline = Date.now() + 65000;
  let complete = false;
  function check() {
    if (complete || Date.now() < deadline) return;
    if (!loading.hidden && error.hidden) {
      loading.hidden = true;
      error.hidden = false;
      error.querySelector('p').textContent = 'El portal no pudo iniciar. Reintenta o vuelve al inicio de sesión.';
      fallback.href = 'login.html';
    }
  }
  const timer = setTimeout(check, 65000);
  document.addEventListener('mj-shell-page-ready', () => {
    complete = true;
    clearTimeout(timer);
  }, {once:true});
  retry.addEventListener('click', () => {
    // Si el shell no terminó de instalarse, este botón aún funciona.
    if (!window.MJAccessReady) location.reload();
  });
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
})();
