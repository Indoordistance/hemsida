/* Sidotelefonerna i toppen snurrar in bakom mitten när deras bilder finns (Simon 4 dec: "animationer faktiskt
   fungerar"). Mittentelefonen står still och syns direkt (SEO-granskningen 11 dec, H4: förut väntade alla tre, och det
   kostade 0,7–1 s på en långsam mobil).

   Snurren är en CSS-animation (sida.css, @keyframes snurr-*). Förut startade den när sidan ritades, och på ett långsamt
   nät var den klar innan bilderna hade kommit, så man såg aldrig att telefonerna snurrade in. Nu väntar sidotelefonerna
   osynliga (de har ändå inte ritats än) tills det här skriptet sätter klassen "snurra" på skärmen, och det gör det när
   deras två bilder är avkodade, eller efter högst 2,5 s. Skriptet är litet och ligger först bland skripten (defer), så
   att det inte väntar på GSAP. Har sidan redan visat telefonerna utan snurr (reserven i sida.css efter 3 s) blir det
   "utan-snurr" i stället, så att inget hoppar. Med "Minska rörelse" och utan JavaScript snurrar de inte, och då göms
   de aldrig (sida.css). Testet heter hemsida_telefonerna_vantar i verktyg/tester/test_hemsida.py.

   Skriptet laddas på alla sidor, och först i det ligger menyradens klara glas (Simon 4 dec, nedan). */

/* Klart glas på menyraden (Simon 4 dec: "kan vi inte ha klart glas på vissa delar").

   Klart glas visar det som ligger under, så skriptet känner efter vad som ligger under raden (document.elementsFromPoint
   och bakgrundsfärgen under, med de halvgenomskinliga lagren lagda på varandra). Raden tonas mörk (.pa-mork på
   raden, .glas) när det mesta under den är mörkt, och varje länk och knapp får den textfärg som ger bäst kontrast där den
   står (.pa-mork på den), räknat med radens och kapslarnas fyllning. Är det blandat under raden, ljust på något
   ställe och mörkt på ett annat (en kant mellan avsnitten passerar under raden), blir raden frostad (.blandat) och all
   text mörk, för en punkt i mitten säger då inte vad som syns bakom texten. Färgerna nedan är desamma som i sida.css
   (Klart glas på menyraden). Utan stöd för backdrop-filter och med "minska genomskinlighet" gör skriptet ingenting
   (raden är då fast). Det räknar om när sidan eller en rad scrollar, när fönstret ändrar storlek och när något fälls ut,
   högst en gång per bildruta. Testet heter hemsida_klart_glas. */
(function () {
  "use strict";
  var huvud = document.querySelector(".sidhuvud");
  var rad = huvud && huvud.querySelector(".glas");
  var stod = window.CSS && CSS.supports &&
    (CSS.supports("backdrop-filter", "blur(1px)") || CSS.supports("-webkit-backdrop-filter", "blur(1px)"));
  if (!rad || !stod || !document.elementsFromPoint) return;

  var TEXT_MORK = [29, 31, 30];      // --text
  var TEXT_LJUS = [246, 243, 236];   // --petrol-text
  var PAPPER = [246, 243, 236];      // sidans bakgrund
  var RAD = { ljus: [253, 253, 253, 0.36], mork: [11, 29, 30, 0.42], frostad: [254, 254, 254, 0.78] };
  var KAPSEL = { ljus: [253, 253, 253, 0.36], mork: [255, 255, 255, 0.12] };
  var DELAR = ".marke, .meny a, .sprakval > summary, .meny-fall > summary";

  function farg(c) {
    var d = (c || "").match(/[\d.]+/g);
    if (!d || d.length < 3) return null;
    return [+d[0], +d[1], +d[2], d.length > 3 ? +d[3] : 1];
  }
  function over(f, u) {
    return [f[0] * f[3] + u[0] * (1 - f[3]), f[1] * f[3] + u[1] * (1 - f[3]), f[2] * f[3] + u[2] * (1 - f[3])];
  }
  function ljushet(c) {
    var l = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  }
  function kontrast(a, b) {
    var x = ljushet(a), y = ljushet(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  // Färgen under raden i punkten (x, y): det översta som inte är sidhuvudet, med sina föräldrars bakgrunder under.
  function under(x, y) {
    var lista = document.elementsFromPoint(x, y);
    for (var i = 0; i < lista.length; i++) {
      if (huvud.contains(lista[i])) continue;
      var lager = [];
      for (var e = lista[i]; e && e.nodeType === 1; e = e.parentElement) {
        var f = farg(getComputedStyle(e).backgroundColor);
        if (f && f[3] > 0) { lager.push(f); if (f[3] >= 1) break; }
      }
      var c = PAPPER;
      for (var j = lager.length - 1; j >= 0; j--) c = over(lager[j], c);
      return c;
    }
    return PAPPER;
  }
  // Ger ljus text (true) om den syns bättre än mörk text på färgen u med fyllningarna.
  function ljusText(u, fyllMork, fyllLjus) {
    return kontrast(TEXT_LJUS, over(fyllMork, u)) > kontrast(TEXT_MORK, over(fyllLjus, u));
  }

  var planerad = false;
  function rakna() {
    planerad = false;
    if (!rad.classList.contains("klart")) return;
    var r = rad.getBoundingClientRect();
    var y = r.top + r.height / 2;
    // Tre rader (nära överkanten, i mitten och nära underkanten) med tre punkter var. Mitten avgör om raden är mörk.
    var morka = 0, alla = [];
    [r.top + 2, y, r.bottom - 2].forEach(function (radY) {
      [0.1, 0.5, 0.9].forEach(function (andel) {
        var mork = ljusText(under(r.left + r.width * andel, radY), RAD.mork, RAD.ljus);
        alla.push(mork);
        if (radY === y && mork) morka++;
      });
    });
    var blandat = alla.some(function (mork) { return mork !== alla[0]; });
    var radMork = !blandat && morka >= 2;
    rad.classList.toggle("blandat", blandat);
    rad.classList.toggle("pa-mork", radMork);
    var fyll = blandat ? RAD.frostad : radMork ? RAD.mork : RAD.ljus;
    Array.prototype.forEach.call(huvud.querySelectorAll(DELAR), function (del) {
      var d = del.getBoundingClientRect();
      if (!d.width) return;
      var u = over(fyll, under(d.left + d.width / 2, y));
      var kapsel = del.tagName === "SUMMARY";
      del.classList.toggle("pa-mork", !blandat &&
        (kapsel ? ljusText(u, KAPSEL.mork, KAPSEL.ljus) : ljusText(u, [0, 0, 0, 0], [0, 0, 0, 0])));
    });
  }
  function planera() {
    if (planerad) return;
    planerad = true;
    window.requestAnimationFrame(rakna);
  }

  var minska = window.matchMedia ? window.matchMedia("(prefers-reduced-transparency: reduce)") : null;
  function lage() {
    var pa = !(minska && minska.matches);
    rad.classList.toggle("klart", pa);
    if (!pa) {
      rad.classList.remove("pa-mork", "blandat");
      Array.prototype.forEach.call(rad.querySelectorAll(".pa-mork"), function (e) { e.classList.remove("pa-mork"); });
    }
    planera();
  }
  if (minska) {
    if (minska.addEventListener) minska.addEventListener("change", lage);
    else if (minska.addListener) minska.addListener(lage);
  }
  // Scroll bubblar inte, så den fångas på vägen ned (capture): då räknas också raderna som scrollar i sidled.
  document.addEventListener("scroll", planera, { passive: true, capture: true });
  window.addEventListener("resize", planera);
  window.addEventListener("load", planera);
  document.addEventListener("toggle", planera, true);
  lage();
})();

/* Telefonerna i toppen (se överst i filen). */
(function () {
  "use strict";
  var skarm = document.querySelector("#topp .fjader-skarm");
  if (!skarm) return;
  // Föremålen som svävar runt telefonerna (sida.css, .svav-sak) gungar bara när toppen syns: annars pausas de
  // (klassen "svav-vila"), så att sidan inte räknar på något som ingen ser.
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (poster) {
      skarm.classList.toggle("svav-vila", !poster[poster.length - 1].isIntersecting);
    }).observe(skarm);
  }
  // Med "Minska rörelse" göms telefonerna aldrig (sida.css) och skärmen får ingen klass, så att sidan är som utan
  // skript. Slås det på mitt i besöket tas klassen bort, och slås det av står telefonerna kvar utan snurr.
  var fraga = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  if (fraga) {
    var byte = function () {
      if (fraga.matches) skarm.classList.remove("snurra", "utan-snurr");
      else skarm.classList.add("utan-snurr");
    };
    if (fraga.addEventListener) fraga.addEventListener("change", byte);
    else if (fraga.addListener) fraga.addListener(byte);
    if (fraga.matches) return;
  }
  // Bara sidotelefonerna väntas in: mitten syns redan och snurrar inte (H4).
  var lager = Array.prototype.slice.call(skarm.querySelectorAll(":scope > .topp-bild:not(.lager-mitten)"));
  var RESERV_MS = 2900;   // reserven i sida.css visar telefonerna efter 3 s
  var klar = false;
  function starta() {
    if (klar || (fraga && fraga.matches)) return;
    klar = true;
    window.clearTimeout(tid);
    var sen = window.performance && performance.now() > RESERV_MS;
    skarm.classList.add(sen ? "utan-snurr" : "snurra");
  }
  var tid = window.setTimeout(starta, 2500);
  Promise.all(lager.map(function (img) {
    if (img.decode) return img.decode().catch(function () { return null; });
    return new Promise(function (svar) {
      if (img.complete) { svar(); return; }
      img.addEventListener("load", svar, { once: true });
      img.addEventListener("error", svar, { once: true });
    });
  })).then(function () { window.requestAnimationFrame(starta); });
})();
