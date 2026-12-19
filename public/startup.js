(function () {
  'use strict';
  var timer;
  function fail(message) {
    if (window.__docuvoiceReady) return;
    var panel = document.getElementById('startup');
    var details = document.getElementById('startup-details');
    if (!panel || !details) return;
    document.getElementById('startup-title').textContent = 'DocuVoice could not finish starting';
    details.textContent = 'DocuVoice 0.3.3\n' + String(message) + '\n\nRuntime: ' + navigator.userAgent;
    document.getElementById('startup-help').hidden = false;
    clearTimeout(timer);
  }
  window.__docuvoiceFail = fail;
  window.addEventListener('error', function (event) {
    fail(event.message || ('Could not load: ' + (event.target && (event.target.src || event.target.href) || 'application resource')));
  }, true);
  window.addEventListener('unhandledrejection', function (event) {
    fail(event.reason && (event.reason.stack || event.reason.message) || String(event.reason));
  });
  timer = setTimeout(function () { fail('Startup timed out. The interface did not initialize within 15 seconds.'); }, 15000);
}());
