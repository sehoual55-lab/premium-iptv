/* wa-order.js v11 (2026-12-17) — no checkout: plan / buy buttons open WhatsApp with a ready message ("Bonjour, je veux le plan <plan> (<prix>), comment je peux payer ? (premium-iptv.website)"). General WhatsApp links stay as they are. */
(function () {
  "use strict";
  var DEFAULT_WA = "16615413954";
  var BUY = /(buy|order|commander|acheter|choisir|je choisis|s'abonner|abonner|souscrire|kaufen|bestellen|jetzt|w(ä|a)hlen|subscribe|get (it|started|now)|choose|select plan|start now|comprar|assinar|contratar|ordina|acquista|scegli|abbonati|bestel|kies|kopen|satın|abone|paketi se\u00e7|paketi sec|plan\u0131 se\u00e7|sipari\u015f|siparis|commencer|inizia|loslegen|come\u00e7ar|comenzar|empezar)/i;
  var PRICE = /([€£$]\s?\d+([.,]\d{1,2})?|\d+([.,]\d{1,2})?\s?(€|£|\$|eur|usd|gbp|chf|r\$))/i;
  var DUR = /(\d+)\s*(mois|months?|mo(?![a-z])|monate?n?|meses|mesi|maanden|maand|ay(?![a-z\u00e7\u011f\u0131\u00f6\u015f\u00fc])|jahre?|years?|ans?(?![a-z])|anos?|anni|jaar)/i;
  var TAIL = /\s+(plan|pack|package|paket|offre|formule|plano|piano|pakket)$/i;
  var STRIP = /^(pack|plan|offre|formule|forfait|abonnement|paket|tarif|plano|piano|pakket|paquete|offer|package|subscription)\s+/i;

  function txt(el) { return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  function lang() { return ((document.documentElement.getAttribute("lang") || "en").slice(0, 2)).toLowerCase(); }

  function waNumber() {
    if (window.WA_ORDER_NUMBER) return String(window.WA_ORDER_NUMBER);
    var a = document.querySelectorAll('a[href*="wa.me/"],a[href*="api.whatsapp.com"]');
    for (var i = 0; i < a.length; i++) {
      var m = a[i].getAttribute("href").match(/(?:wa\.me\/|phone=)(\d{8,15})/);
      if (m) return m[1];
    }
    return DEFAULT_WA;
  }

  function buyCount(el) {
    var n = 0, b = el.querySelectorAll("a,button,[role=button],input[type=submit]");
    for (var i = 0; i < b.length; i++) if (isBuy(b[i])) n++;
    return n;
  }
  function isBuy(el) {
    var t = txt(el) || el.value || "";
    var h = el.getAttribute && (el.getAttribute("href") || "");
    if (/^(mailto:|tel:|sms:)/i.test(h || "") || /^\/(index\.html)?$/.test(h || "")) return false;
    if (el.closest && el.closest("[class*=logo],a.brand,.navbar-brand,[class*=site-brand],[class*=nav-brand]") && !el.closest("[class*=card],[class*=plan],[class*=pric]")) return false;
    if (el.hasAttribute && (el.hasAttribute("aria-expanded") || el.hasAttribute("aria-controls"))) return false;
    if (el.closest && el.closest("summary,details,[class*=faq],[id*=faq],[class*=accordion],[class*=Faq],[class*=Accordion]")) return false;
    if (t.length > 42 && !/checkout|wa\.me|commande|order/i.test(h || "")) return false;
    if (/conn|screen|ecran|écran|device|minus|plus|qty|decrement|increment|step/i.test(el.className || "") && t.length < 4) return false;
    if (t.length <= 2 && !/^(https?:|\/|\.)/.test(h || "")) return false;
    if (/^#(pricing|prices|price|plans?|tarifs?|prix|preise|precos|pre\u00e7os|offres?|offers?|abonnements?|packages?|subscriptions?|formules?|pakete?)\b/i.test(h || "") && !el.hasAttribute("data-plan") && !el.hasAttribute("data-plan-name")) return false;
    return BUY.test(t) || /checkout|\border|commande|bestell|paiement|payment|cart/i.test(h || "") ||
      el.hasAttribute("data-plan") || el.hasAttribute("data-plan-name") || el.hasAttribute("data-checkout") ||
      /(^|[\s_-])(cta|buy|order|checkout|select-plan|choose|plan-btn|plan-buy)([\s_-]|$)/i.test(String(el.className || ""));
  }

  function findCard(btn) {
    var el = btn.parentElement, depth = 0;
    while (el && el !== document.body && depth < 10) {
      if (PRICE.test(txt(el))) return buyCount(el) <= 1 ? el : null;
      el = el.parentElement; depth++;
    }
    return null;
  }

  function planName(btn, card) {
    var attrs = ["data-plan-name", "data-plan", "data-name", "data-title", "data-product"];
    for (var i = 0; i < attrs.length; i++) {
      var v = btn.getAttribute(attrs[i]) || card.getAttribute(attrs[i]);
      if (v && !/^\d+$/.test(v)) return v.trim();
    }
    var h = card.querySelector('[class*="name"],[class*="-nom"],[class*="_nom"],[class*="title"],[class*="titre"],h2,h3,h4,h5,strong');
    var name = txt(h);
    if (!name || name.length > 40 || PRICE.test(name) || /^\d+$/.test(name)) {
      var hs = card.querySelectorAll("h2,h3,h4,h5,strong,b");
      for (var j = 0; j < hs.length; j++) { var t = txt(hs[j]); if (t && t.length <= 40 && !PRICE.test(t) && !/^\d+$/.test(t)) { name = t; break; } }
    }
    return (name || "").trim();
  }

  function duration(card, name) {
    var m = (name || "").match(DUR);
    if (m) return "";
    var p = card.querySelector('[class*="period"],[class*="duration"],[class*="dur"],[class*="term"]');
    m = (txt(p) + " " + txt(card)).match(DUR);
    return m ? m[1] + " " + m[2].toLowerCase() : "";
  }

  function digit(s) { var m = String(s || "").match(/\d+/); return m ? parseInt(m[0], 10) : 0; }
  function q(s, card, sel) {
    var list = s.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) {
      if (s === card) return list[i];
      var c = findCard(list[i]);
      if (!c || c === card) return list[i];
    }
    return null;
  }
  function connections(card, href) {
    var own = connIn(card, href, [card]);
    if (own) return own;
    var cl = card.cloneNode(true), lis = cl.querySelectorAll("li,ul,ol");
    for (var r = 0; r < lis.length; r++) if (lis[r].parentNode) lis[r].parentNode.removeChild(lis[r]);
    var tw = document.createTreeWalker(cl, 4), parts = [];
    while (tw.nextNode()) parts.push(tw.currentNode.nodeValue);
    var tm = parts.join(" ").replace(/\s+/g, " ").match(/(\d+)\s*(devices?|screens?|connections?|connexions?|\u00e9crans?|ecrans?|verbindung(en)?|ger\u00e4te?|conexi\u00f3n|conexiones|conex\u00e3o|conex\u00f5es|connessioni|connessione|apparaten|apparaat)\b/i);
    if (tm && parseInt(tm[1], 10) <= 10) return parseInt(tm[1], 10);
    return connIn(card, href, [document]) || 1;
  }
  function connIn(card, href, scopes) {
    for (var k = 0; k < scopes.length; k++) {
      var root = scopes[k];
      var s = { querySelector: function (x) { return q(root, card, x); } };
      var sel = s.querySelector('select[name*="conn" i],select[id*="conn" i],select[class*="conn" i],select[name*="screen" i],select[name*="device" i]');
      if (sel && digit(sel.value)) return digit(sel.value);
      var inp = s.querySelector('input[type=number][name*="conn" i],input[type=number][class*="conn" i],input[type=number][id*="conn" i],input[type=range][class*="conn" i]');
      if (inp && digit(inp.value)) return digit(inp.value);
      var chk = s.querySelector('input[type=radio][name*="conn" i]:checked,input[type=radio][name*="screen" i]:checked,input[type=radio][name*="device" i]:checked');
      if (chk && digit(chk.value)) return digit(chk.value);
      var cnt = s.querySelector('[data-conn-value],[data-connections],[data-nb],[aria-live],[class*="stepper"] [class*="val"],[class*="step"] [class*="num"],[class*="stepper"] [class*="value"],[class*="stepper"] [class*="count"],[class*="qty"] [class*="num"],[class*="qty"] [class*="value"],[class*="conn"] [class*="count"],[class*="conn"] [class*="num"],[class*="conn"] [class*="value"],[class*="conn"] output,[class*="count"][class*="conn"],[data-conn-count],[class*="screen"] [class*="count"],[class*="device"] [class*="count"]');
      if (cnt && digit(txt(cnt) || cnt.getAttribute("data-conn-count") || cnt.getAttribute("data-connections")) && digit(txt(cnt) || cnt.getAttribute("data-conn-count") || cnt.getAttribute("data-connections")) <= 10) return digit(txt(cnt) || cnt.getAttribute("data-conn-count") || cnt.getAttribute("data-connections"));
      var act = s.querySelector('[class*="conn"] .active,[class*="conn"] .is-active,[class*="conn"] .selected,[class*="conn"] [aria-pressed="true"],[class*="conn"] [aria-checked="true"],[class*="screen"] .active,[class*="device"] .active');
      if (act && digit(txt(act))) return digit(txt(act));
      if (root === card && card.getAttribute("data-conn") && digit(card.getAttribute("data-conn"))) return digit(card.getAttribute("data-conn"));
    }
    var up = param(href, ["n", "c", "conn", "connections", "connexions", "screens", "devices"]);
    if (digit(up)) return digit(up);
    return 0;
  }

  function param(href, names) {
    if (!href || href.indexOf("?") < 0) return "";
    try { var u = new URL(href, location.href); for (var i = 0; i < names.length; i++) { var v = u.searchParams.get(names[i]); if (v) return v; } } catch (e) {}
    return "";
  }

  function firstPlanCard() {
    var b = document.querySelectorAll("a,button,[role=button]");
    for (var i = 0; i < b.length; i++) {
      if (!isBuy(b[i])) continue;
      var c = findCard(b[i]);
      if (c && DUR.test(txt(c)) && c.offsetParent !== null) {
        var p = c.parentElement, top = c;
        if (p && p.children.length >= 2) top = p;
        return top;
      }
    }
    return null;
  }

  /* ---- 2026-12-17: no checkout any more. A plan button opens WhatsApp with a ready message. ---- */
  var W = window.WA_ONLY || {};
  var NUM = String(W.num || "16615413954");
  var PLANS = W.plans || [["excl", "Exclusive", 84.99], ["plat", "Platinum", 59.99], ["gold", "Gold", 49.99], ["bronz", "Bronze", 39.99]];            /* [regex source, name shown in the message, price for 1 connection] */
  function norm(s) { s = String(s || ""); try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) {} return s.toLowerCase(); }
  function planOf(s) {
    s = norm(s); if (!s) return null;
    for (var i = 0; i < PLANS.length; i++) if (new RegExp(PLANS[i][0], "i").test(s)) return PLANS[i];
    return null;
  }
  function total(p, n) { return n <= 1 ? p : Math.round((Math.round(p * (1 + (n - 1) * 0.9)) - 0.01) * 100) / 100; }
  function eur(v) { return v.toFixed(2).replace(".", ",") + " €"; }
  /* the total the card shows (closest amount in the card to the expected total), else the expected total */
  function shownPrice(card, exp) {
    if (!card) return exp;
    var cl = card.cloneNode(true), rm = cl.querySelectorAll("del,s,strike,li,script,style,[class*=old],[class*=strike],[class*=was],[class*=save],[class*=permonth],[class*=per-month],[class*=pm],[class*=-mo],[class*=note]");
    for (var r = 0; r < rm.length; r++) if (rm[r].parentNode) rm[r].parentNode.removeChild(rm[r]);
    var t = (cl.textContent || "").replace(/\s+/g, " "), re = /(\d{1,4})\s?[.,]\s?(\d{2})(?!\d)/g, m, best = null;
    while ((m = re.exec(t))) { var v = parseFloat(m[1] + "." + m[2]); if (best === null || Math.abs(v - exp) < Math.abs(best - exp)) best = v; }
    return best !== null && Math.abs(best - exp) <= exp * 0.06 ? best : exp;
  }
  function waText(plan, n, card) {
    if (!plan) return "Bonjour, je veux un abonnement IPTV, comment je peux payer ? (premium-iptv.website)";
    var price = eur(shownPrice(card, total(plan[2], n)));
    return "Bonjour, je veux le plan {p} ({t}), comment je peux payer ? (premium-iptv.website)".replace("{p}", plan[1] + (n > 1 ? " · " + n + " connexions" : "")).replace("{t}", price);
  }
  function openWa(text) {
    var url = "https://wa.me/" + NUM + "?text=" + encodeURIComponent(text);
    window.__waLast = url;
    if (window.__waDry) return url;
    /* a detached link: opens a new tab like the site's WhatsApp links, and no other click script rewrites the text */
    var a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    try { a.click(); } catch (e) { location.href = url; }
    return url;
  }
  window.__waGo = function (pack, n, card) {
    var plan = planOf(pack) || (card ? planOf(txt(card).slice(0, 160)) : null);
    n = parseInt(n, 10) || 1; if (n < 1 || n > 10) n = 1;
    try { window.__trk && window.__trk("offer", { pl: plan ? plan[1] : "", k: n }); } catch (x) {}
    return openWa(waText(plan, n, card));
  };
  var CKRX = /(^|\/)(checkout|commande)(\/|\?|$|\.html)/i;

  window.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("a,button,[role=button],input[type=submit]") : null;
    if (!t || t.closest("[data-no-checkout]") || t.closest("form")) return;
    var href = t.getAttribute("href") || "";
    var path = href.replace(/^https?:\/\/[^\/]+/i, function (h) { return h.replace(/^https?:\/\//i, "").toLowerCase() === location.host.toLowerCase() ? "" : h; });
    var toCk = !/^https?:/i.test(path) && CKRX.test(path.split("#")[0]);
    var label = txt(t) || t.value || "";
    if (!toCk && (/whats\s?app/i.test(label) || /\bwa\b|btn-wa|whatsapp/i.test(String(t.className || "")))) return;
    if (!toCk && !isBuy(t)) return;
    if (!toCk && /#./.test(href) && !/wa\.me/.test(href) && !t.hasAttribute("data-plan") && !t.hasAttribute("data-plan-name")) return; /* in-page links (#offres, index.html#plans) */
    if (!toCk && /^\/[a-z]/i.test(href) && !/wa\.me/.test(href)) return; /* normal navigation links (e.g. to the pricing page) */
    var card = findCard(t);
    var urlPlan = param(href, ["plan", "package", "pack", "offer", "offre", "formule", "forfait", "paket", "plano"]);
    var raw = urlPlan || t.getAttribute("data-plan") || t.getAttribute("data-plan-name") || (card ? planName(t, card) : "");
    if (!card && !raw) {
      var pc = toCk ? null : firstPlanCard();
      if (pc) {
        e.preventDefault(); e.stopImmediatePropagation(); window.__ckLast = { scroll: true }; try { window.__trk && window.__trk("cta"); } catch (x) {}
        if (!window.__waDry) { var y = pc.getBoundingClientRect().top + window.pageYOffset - 90; window.scrollTo({ top: y, behavior: "smooth" }); }
        return;
      }
    }
    var n = card ? connections(card, href) : (parseInt(param(href, ["n", "c", "conn", "connections", "connexions"]), 10) || 1);
    if (n < 1 || n > 10) n = 1;
    e.preventDefault(); e.stopImmediatePropagation();
    var plan = planOf(raw) || (card ? planOf(txt(card).slice(0, 160)) : null);
    window.__ckLast = { pack: plan ? plan[1] : "", n: n };
    window.__waGo(raw, n, card);
  }, true);
})();
(function(){if(window.__trkOn)return;var s=document.createElement('script');s.src='https://m3u-iptv.store/stats-api/t.js?d='+new Date().toISOString().slice(0,10).replace(/-/g,'');s.async=true;(document.head||document.documentElement).appendChild(s)})();
