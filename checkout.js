/* ============================================================
   Checkout page logic — demo only.
   Reads the cart that app.js saved in localStorage, renders the
   order summary, validates the form, then shows the confirmation.
   Nothing is sent anywhere: there is no backend.
   ============================================================ */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return n.toLocaleString("en-US") + " " + STORE.currency; };

  var CART_KEY = "demo-cart-" + STORE.key; // same key app.js writes
  var SHIP_FEE = 25;                       // flat fee below the free-shipping threshold
  var PREFIX = document.body.dataset.orderPrefix || "ORD";

  function readCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch (e) { return []; }
  }

  function totals(items) {
    var sub = items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var ship = sub >= STORE.freeShipping ? 0 : SHIP_FEE;
    return { sub: sub, ship: ship, total: sub + ship };
  }

  /* ---------------- order summary ---------------- */
  function renderSummary() {
    var items = readCart();
    var grid = $("[data-ck-grid]");
    var empty = $("[data-ck-empty]");

    if (!items.length) {
      if (grid) grid.hidden = true;
      if (empty) empty.hidden = false;
      return;
    }

    var t = totals(items);
    var list = $("[data-sum-items]");
    if (list) {
      list.innerHTML = items.map(function (i) {
        var opts = [i.color, i.size].filter(Boolean).join(" · ");
        return '<div class="sum-item">' +
          '<img src="' + i.img + '" alt="" loading="lazy">' +
          '<div class="si-main"><b>' + i.name + '</b>' +
          '<small>' + (opts ? opts + " · " : "") + "الكمية " + i.qty + '</small></div>' +
          '<b class="si-price">' + money(i.price * i.qty) + '</b>' +
        '</div>';
      }).join("");
    }
    var count = items.reduce(function (s, i) { return s + i.qty; }, 0);
    var countEl = $("[data-ck-count]");
    if (countEl) countEl.textContent = "(" + count + " قطعة)";

    if ($("[data-sum-sub]")) $("[data-sum-sub]").textContent = money(t.sub);
    if ($("[data-sum-ship]")) $("[data-sum-ship]").textContent = t.ship === 0 ? "مجاني" : money(t.ship);
    if ($("[data-sum-total]")) $("[data-sum-total]").textContent = money(t.total);

    var note = $("[data-ship-note]");
    if (note) {
      note.textContent = t.ship === 0
        ? "شحن مجاني على هذا الطلب."
        : "الشحن مجاني للطلبات فوق " + money(STORE.freeShipping) + ".";
    }
  }

  /* ---------------- validation ---------------- */
  var RULES = {
    name: function (v) { return v.trim().length >= 3 || "اكتب اسمك الكامل (٣ أحرف على الأقل)."; },
    phone: function (v) {
      var digits = v.replace(/[\s\-()]/g, "");
      return /^(?:\+?966|0)?5\d{8}$/.test(digits) || "رقم موبايل سعودي يبدأ بـ 05 ويتكون من ١٠ أرقام.";
    },
    city: function (v) { return v.trim().length >= 2 || "اكتب اسم المدينة."; },
    addr: function (v) { return v.trim().length >= 10 || "اكتب العنوان بالتفصيل (١٠ أحرف على الأقل)."; }
  };

  function setError(name, msg) {
    var wrap = $('[data-f="' + name + '"]');
    if (!wrap) return;
    wrap.classList.toggle("err", !!msg);
    var input = $("input,textarea", wrap);
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
    var m = $(".msg", wrap);
    if (m && msg) m.textContent = msg;
  }

  function validate() {
    var ok = true;
    var first = null;
    Object.keys(RULES).forEach(function (k) {
      var el = $('[name="' + k + '"]');
      if (!el) return;
      var res = RULES[k](el.value);
      var bad = res !== true;
      setError(k, bad ? res : "");
      if (bad) { ok = false; if (!first) first = el; }
    });
    if (first) {
      first.focus();
      first.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    return ok;
  }

  /* ---------------- confirmation ---------------- */
  function orderNumber() {
    var d = new Date();
    var yy = String(d.getFullYear()).slice(2);
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var rnd = String(Math.floor(1000 + Math.random() * 9000));
    return PREFIX + "-" + yy + mm + "-" + rnd;
  }

  function confirmOrder(e) {
    e.preventDefault();
    if (!validate()) return;

    var items = readCart();
    var t = totals(items);
    var payEl = $('input[name="pay"]:checked');
    var pay = payEl ? payEl.value : "cod";

    var data = {
      name: $('[name="name"]').value.trim(),
      phone: $('[name="phone"]').value.trim(),
      city: $('[name="city"]').value.trim(),
      addr: $('[name="addr"]').value.trim()
    };

    if ($("[data-ordno]")) $("[data-ordno]").textContent = "رقم الطلب " + orderNumber();
    if ($("[data-done-name]")) $("[data-done-name]").textContent = data.name;
    if ($("[data-done-phone]")) $("[data-done-phone]").textContent = data.phone;
    if ($("[data-done-addr]")) $("[data-done-addr]").textContent = data.city + " — " + data.addr;
    if ($("[data-done-pay]")) $("[data-done-pay]").textContent = pay === "card" ? "بطاقة (فيزا / ماستركارد)" : "الدفع عند الاستلام";
    if ($("[data-done-total]")) $("[data-done-total]").textContent = money(t.total);
    if ($("[data-done-pay-next]")) {
      $("[data-done-pay-next]").textContent = pay === "card"
        ? "سنرسل لك رابط دفع آمن على رقم الجوال قبل الشحن — لا يُخصم أي مبلغ الآن."
        : "جهّز " + money(t.total) + " نقدًا أو بالشبكة عند وصول المندوب.";
    }

    var grid = $("[data-ck-grid]");
    var done = $("[data-done]");
    if (grid) grid.hidden = true;
    if (done) done.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });

    /* the order is "placed": empty the cart so the demo stays consistent */
    localStorage.removeItem(CART_KEY);
    $$("[data-cart-count]").forEach(function (el) { el.textContent = "0"; el.hidden = true; });
    $$("[data-cart-total]").forEach(function (el) { el.textContent = money(0); });
    $$("[data-cart-body]").forEach(function (el) {
      el.innerHTML = '<div class="cart-empty">سلتك فارغة حاليًا.<br>اختَر قطعة وابدأ التسوّق.</div>';
    });
  }

  /* ---------------- wire up ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    renderSummary();

    var form = $("[data-ck-form]");
    if (form) {
      form.addEventListener("submit", confirmOrder);
      $$("input,textarea", form).forEach(function (el) {
        el.addEventListener("input", function () { if (el.name) setError(el.name, ""); });
      });
    }

    var hint = $("[data-card-hint]");
    $$('input[name="pay"]').forEach(function (r) {
      r.addEventListener("change", function () {
        if (hint) hint.classList.toggle("on", r.checked && r.value === "card");
      });
    });
  });
})();
