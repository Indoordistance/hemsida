/* se_appen.js: #se-appen på startsidan (Simon 21 dec 2026: "nya skärmdumpar" och "kan man inte få testa att logga ett
   pass på en konstgjord telefon på hemsidan").

   1. Skärmarna: pilarna under raden (hidden i html:en) visas och flyttar raden en skärm åt gången. Utan JavaScript
      scrollar raden ändå, med fingret, musen eller piltangenterna (raden är en region med tabindex="0").
   2. Provtelefonen (hidden i html:en, så att den aldrig syns utan JavaScript): Dagens pass som i appen. Spara går att
      trycka på när frågorna är besvarade, och vid Vila göms minuterna och känslan, som i appen. Ett sparat pass visas
      som i Logga: berömmet, veckan (pass, tid och vilodagar) och raden under Dina pass. Orden står i html:en (appens
      egna, mallar._prova), och talen sätts in här ({n}, {h} och {m}).

   Inget sparas och inget skickas: passen finns bara i minnet tills sidan laddas om. Skriptet sparar ingenting i
   webbläsaren och använder inte nätet (testerna hemsida_prova_logga och hemsida_kakor_stammer_med_appen). */
(function () {
  "use strict";

  var minska = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function skarmar() {
    var rad = document.getElementById("skarmrad");
    var styr = document.querySelector("#se-appen .skarm-styr");
    if (!rad || !styr) return;
    var lista = rad.querySelectorAll(".app-skarm");
    var forra = styr.querySelector('[data-riktning="-1"]');
    var nasta = styr.querySelector('[data-riktning="1"]');
    styr.hidden = false;

    function steg() {
      return lista.length > 1 ? lista[1].offsetLeft - lista[0].offsetLeft : rad.clientWidth;
    }
    function uppdatera() {
      var slut = rad.scrollWidth - rad.clientWidth - 2;
      forra.disabled = rad.scrollLeft <= 2;
      nasta.disabled = rad.scrollLeft >= slut;
    }
    [forra, nasta].forEach(function (knapp) {
      knapp.addEventListener("click", function () {
        var riktning = Number(knapp.getAttribute("data-riktning"));
        rad.scrollBy({ left: riktning * steg(), behavior: minska && minska.matches ? "auto" : "smooth" });
      });
    });
    rad.addEventListener("scroll", uppdatera, { passive: true });
    window.addEventListener("resize", uppdatera);
    uppdatera();
  }

  function prova() {
    var rot = document.querySelector("[data-prova]");
    if (!rot) return;
    var form = rot.querySelector("[data-prova-form]");
    var klart = rot.querySelector("[data-prova-klart]");
    var spara = form.querySelector(".prova-spara");
    var hjalp = form.querySelector(".prova-hjalp");
    var berom = klart.querySelector("[data-prova-berom]");
    var vecka = klart.querySelector("[data-prova-vecka]");
    var listan = klart.querySelector("[data-prova-lista]");
    var ont = klart.querySelector("[data-prova-ont]");
    var igen = klart.querySelector("[data-prova-igen]");
    var meddelande = rot.querySelector("[data-prova-meddelande]");
    var pass = [];   // bara i minnet
    rot.hidden = false;

    // En mall ur data-attributen med talen insatta, till exempel "{n} pass" -> "2 pass".
    function mall(namn, varden) {
      return (rot.getAttribute("data-" + namn) || "").replace(/\{(\w+)\}/g, function (_, k) {
        return Object.prototype.hasOwnProperty.call(varden, k) ? String(varden[k]) : "";
      });
    }
    function valt(namn) {
      return form.querySelector('input[name="prova-' + namn + '"]:checked');
    }
    function etikett(input) {
      return input ? input.parentNode.textContent.replace(/\s+/g, " ").trim() : "";
    }
    function fraga(namn) {
      return form.querySelector('[data-fraga="' + namn + '"]');
    }
    function arVila() {
      var typ = valt("typ");
      return !!typ && typ.value === "vila";
    }
    function klar() {
      if (!valt("typ") || !valt("somn") || !valt("ont")) return false;
      return arVila() || (!!valt("minuter") && !!valt("kansla"));
    }
    function uppdatera() {
      var vila = arVila();
      fraga("minuter").hidden = vila;
      fraga("kansla").hidden = vila;
      var ok = klar();
      spara.disabled = !ok;
      hjalp.hidden = ok;
    }
    // Tiden som i appens Logga: under en timme i minuter, hela timmar i timmar, annars båda.
    function tid(minuter) {
      if (minuter < 60) return mall("tid-min", { m: minuter });
      if (minuter % 60 === 0) return mall("tid-h", { h: minuter / 60 });
      return mall("tid-h-min", { h: Math.floor(minuter / 60), m: minuter % 60 });
    }
    function antal(n, ett, fler) {
      return mall(n === 1 ? ett : fler, { n: n });
    }
    function rad(p) {
      var li = document.createElement("li");
      var forst = document.createElement("span");
      forst.textContent = [mall("idag", {}), p.typ].concat(p.vila ? [] : [tid(p.minuter)]).join(" · ");
      var sedan = document.createElement("span");
      sedan.className = "prova-rad-mer";
      sedan.textContent = (p.vila ? [p.somn] : [p.kansla, p.somn]).join(" · ");
      li.appendChild(forst);
      li.appendChild(sedan);
      return li;
    }
    function visa() {
      var senaste = pass[0];
      var traning = 0;
      var minuter = 0;
      var vilodagar = 0;
      pass.forEach(function (p) {
        if (p.vila) vilodagar += 1;
        else { traning += 1; minuter += p.minuter; }
      });
      berom.textContent = mall(senaste.vila ? "berom-vila" : "berom", {});
      vecka.textContent = [antal(traning, "antal-pass-ett", "antal-pass"), tid(minuter),
                           antal(vilodagar, "vilodag-en", "vilodagar")].join(" · ");
      while (listan.firstChild) listan.removeChild(listan.firstChild);
      pass.forEach(function (p) { listan.appendChild(rad(p)); });
      ont.hidden = senaste.ont === "nej";
      meddelande.textContent = berom.textContent + " " + vecka.textContent;
    }

    form.addEventListener("change", uppdatera);
    spara.addEventListener("click", function () {
      if (!klar()) return;
      var typ = valt("typ");
      var vila = typ.value === "vila";
      pass.unshift({
        vila: vila,
        typ: etikett(typ),
        minuter: vila ? 0 : Number(valt("minuter").value),
        kansla: vila ? "" : etikett(valt("kansla")),
        somn: etikett(valt("somn")),
        ont: valt("ont").value
      });
      visa();
      form.hidden = true;
      klart.hidden = false;
      klart.focus();
    });
    igen.addEventListener("click", function () {
      Array.prototype.forEach.call(form.querySelectorAll("input:checked"), function (i) { i.checked = false; });
      uppdatera();
      klart.hidden = true;
      form.hidden = false;
      var forsta = form.querySelector('input[name="prova-typ"]');
      if (forsta) forsta.focus();
    });
    uppdatera();
  }

  function start() {
    skarmar();
    prova();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
