/* Public menu reader. Uses JSONP to avoid browser CORS restrictions.
   This file is intentionally read-only. Order submission is added in Phase 4. */
(function () {
  "use strict";

  const API_URL = "https://script.google.com/macros/s/AKfycbymci2YT3UDMPs5ZyGIg-2s5LutUuC_QUlqGURIih-iIAdNj5c0tRRS4ZYFy6-MQB4f/exec";

  function fetchMenu(timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const callbackName = "__qrMenu_" + Date.now() + "_" +
        Math.random().toString(36).slice(2);
      const script = document.createElement("script");
      let finished = false;

      const cleanup = () => {
        if (script.parentNode) script.parentNode.removeChild(script);
        try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
        clearTimeout(timer);
      };

      const finish = (fn, value) => {
        if (finished) return;
        finished = true;
        cleanup();
        fn(value);
      };

      window[callbackName] = (payload) => {
        if (!payload || payload.success !== true || !Array.isArray(payload.menu)) {
          finish(reject, new Error(payload?.error || "The menu response was invalid."));
          return;
        }
        finish(resolve, payload);
      };

      const timer = setTimeout(() => {
        finish(reject, new Error("The menu is taking too long to load. Please try again."));
      }, timeoutMs);

      script.onerror = () => finish(reject, new Error("Could not connect to the menu server."));
      script.src = API_URL + "?callback=" + encodeURIComponent(callbackName) +
        "&_=" + Date.now();
      document.head.appendChild(script);
    });
  }

  window.QRMenuAPI = { fetchMenu };
})();
