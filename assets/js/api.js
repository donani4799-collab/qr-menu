
/* Olive Cafe API: public menu + customer order submission */
(function () {
  "use strict";

  const API_URL =
    "https://script.google.com/macros/s/AKfycbymci2YT3UDMPs5ZyGIg-2s5LutUuC_QUlqGURIih-iIAdNj5c0tRRS4ZYFy6-MQB4f/exec";

  function fetchMenu(timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const callbackName = "__qrMenu_" + Date.now() + "_" +
        Math.random().toString(36).slice(2);
      const script = document.createElement("script");
      let finished = false;

      const cleanup = () => {
        script.remove();
        delete window[callbackName];
        clearTimeout(timer);
      };

      const finish = (fn, value) => {
        if (finished) return;
        finished = true;
        cleanup();
        fn(value);
      };

      window[callbackName] = payload => {
        if (!payload || payload.success !== true ||
            !Array.isArray(payload.menu)) {
          finish(reject, new Error(payload?.error || "Invalid menu response."));
          return;
        }
        finish(resolve, payload);
      };

      const timer = setTimeout(() => {
        finish(reject, new Error("Menu loading timed out."));
      }, timeoutMs);

      script.onerror = () =>
        finish(reject, new Error("Could not connect to menu server."));

      script.src = API_URL + "?callback=" +
        encodeURIComponent(callbackName) + "&_=" + Date.now();

      document.head.appendChild(script);
    });
  }

  function submitOrder(order, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const iframe = document.createElement("iframe");
      const frameName = "olive_order_" + Date.now();

      iframe.name = frameName;
      iframe.style.display = "none";
      iframe.setAttribute("title", "Order submission");

      const form = document.createElement("form");
      form.method = "POST";
      form.action = API_URL;
      form.target = frameName;
      form.style.display = "none";

      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "payload";
      input.value = JSON.stringify({
        action: "placeOrder",
        idempotencyKey: order.idempotencyKey,
        tableId: order.tableId,
        customerName: order.customerName || "",
        instructions: order.instructions || "",
        items: order.items.map(item => ({
          itemId: item.itemId,
          quantity: item.quantity
        }))
      });

      form.appendChild(input);
      document.body.append(iframe, form);

      let finished = false;

      const cleanup = () => {
        window.removeEventListener("message", onMessage);
        clearTimeout(timer);
        form.remove();
        iframe.remove();
      };

      const finish = (fn, value) => {
        if (finished) return;
        finished = true;
        cleanup();
        fn(value);
      };

      const onMessage = event => {
        // Accept responses only from this specific submission iframe.
        if (event.source !== iframe.contentWindow) return;

        const message = event.data;

        if (!message || message.type !== "OLIVE_CAFE_RESULT") return;

        const result = message.data;

        if (result && result.success) {
          finish(resolve, result);
        } else {
          finish(reject, new Error(
            result?.error || "Your order could not be placed."
          ));
        }
      };

      window.addEventListener("message", onMessage);

      const timer = setTimeout(() => {
        finish(reject, new Error(
          "Order confirmation timed out. Please check with restaurant staff before retrying."
        ));
      }, timeoutMs);

      document.body.appendChild(form);
      form.submit();
    });
  }

  window.QRMenuAPI = {
    fetchMenu,
    submitOrder
  };
})();
