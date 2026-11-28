/* Rörelsen på hemsidan (plan 7, uppgift 3c, och sedan uppgift 3e: Apple-stil). Simon 7 nov: lugn rörelse som känns
   proffsig men aldrig gömmer något. Simon 12 nov: rik men seriös. Simon 21 nov: "ta stor inspiration av vad Apple gör".

   - Banan: de nio linjerna mellan de åtta banorna ritas in en gång när sidan laddas (cirka 1,2 s), i löpriktningen
     (moturs, från höger till vänster över bågen) och den innersta först.
   - Toppen: de två telefonerna bakom hemskärmen tonas in. På datorn fälls de ut från mitten (solfjädern) och rör sig
     lite i olika takt när man scrollar förbi toppen. På mobilen tonas de bara in, utan transform.
   - Rubriker och kort tonas upp och glider 16 px när de kommer in i bild (0,5 s, power2.out, 0,08 s mellan dem, högst
     sex åt gången), bara från 761 px. På mobilen står de direkt: en ScrollTrigger-punkt per kort kostade för mycket
     på långsamma telefoner (granskningen av 3e). Flyttas fokus in i ett kort som inte har kommit in än, syns det
     direkt.
   - "Så funkar det" (bara på datorn, från 900 px): klassen "fast" gör att telefonen står still (sticky i sida.css)
     medan stegen scrollas förbi. Det steg vars text står mitt på skärmen lyser upp, de andra tonas ned (men klarar
     ändå AA), och bilden byts till stegets. Står tangentbordets fokus i ett steg (till exempel "Läs mer" i
     steg 2) är det steget aktivt. När man har scrollat förbi avsnittet tas allt bort igen.
   - 38 % räknas upp från 0 när siffran syns. Html:en har "38 %" två gånger: en visuellt dold text som skärmläsaren
     läser och siffran som syns (aria-hidden). Skriptet byter bara siffran som syns, i textnoden.
   - "Läs mer" och de vanliga frågorna: texten glider fram när de öppnas och tonas bort när de stängs. <details>
     öppnas och stängs som vanligt, också med tangentbordet och utan JavaScript.

   - Toppen (uppgift 3f): telefonerna från Blender är en bild. På datorn lyfter den när sidan laddas och följer scrollen
     lite; den tonas aldrig, och på mobilen står den still.
   - "Så funkar det" (uppgift 3h): föremålen från Blender (stoppuret, visselpipan och pratbubblan) tonas över i
     varandra på samma plats, och det nya växer lite (från 96 %). Ramen från 3f är borta.

   Utan GSAP och också med "Minska rörelse" (det är beteende, inte rörelse): höjdpunkterna i "Allt i en app" (uppgift
   3f) får prickar och play/paus, och menyn för mobilen stängs när man väljer en länk eller trycker Esc. Korten byts av
   sig själva bara när rörelse är tillåten.

   Regler (briefen): bara transform och opacity animeras. Inget göms i html eller css, startläget sätts här, så sidan
   är hel om skripten inte laddas. All rörelse ligger i gsap.matchMedia() med (prefers-reduced-motion: no-preference):
   med "Minska rörelse" körs ingen rörelse och sidan ser ut som utan JavaScript. Har sidan redan ritats när skripten
   körs (långsamt nät) göms inget som syns, så att inget blinkar. Ingen smooth scroll och ingen html som text. Testerna
   heter hemsida_rorelse_*, hemsida_kortrad, hemsida_sticky_steg och hemsida_hojdpunkter i verktyg/tester/test_hemsida.py. */
(function () {
  "use strict";

  function alla(valjare, rot) {
    return Array.prototype.slice.call((rot || document).querySelectorAll(valjare));
  }

  var minska = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  // --- Höjdpunkterna (uppgift 3f, som "Get the highlights." på Apples sidor) -------------------------------------
  // Prickarna och play/paus-knappen har hidden i html:en, så att det aldrig finns knappar som inte gör något. En prick
  // visar sitt kort. Korten byts av sig själva var 6:e sekund, men bara när raden syns (minst hälften, med
  // IntersectionObserver, så att mobilen inte får fler ScrollTrigger-punkter) och rörelse är tillåten. Bytet vilar när
  // muspekaren är över raden, när tangentbordets fokus står i raden eller på en prick och när fliken är dold, och det
  // fortsätter efteråt. Scrollar man raden själv flyttas aria-current med och bytet pausas. Efter sista kortet stannar
  // det, och "Spela" börjar om från det första. Med "Minska rörelse" byts korten aldrig av sig själva (WCAG 2.2.2); trycker
  // man "Spela" byts de utan glidning. Lägena står i data-lage på .hojd-styr: spelar, pausad eller stopp (sida.css
  // visar ikonen och fyller stapeln). Bara setTimeout och Date.now, så att testet kan styra tiden.
  function hojdpunkter() {
    var rad = document.querySelector("[data-kortrad]");
    var styr = document.querySelector(".hojd-styr");
    if (!rad || !styr || !("IntersectionObserver" in window)) return;
    var kort = alla(".appkort", rad);
    var prickar = alla(".prick", styr);
    var knapp = styr.querySelector(".spela");
    if (!kort.length || prickar.length !== kort.length || !knapp) return;
    var TID = 6000;
    var aktiv = 0;
    var lage = minska && minska.matches ? "stopp" : "spelar";
    var vila = { utanfor: true, mus: false, fokus: false, dold: document.hidden };
    var kvar = TID;
    var slut = 0;
    var timer = null;
    var mal = -1;         // scrollLeft som raden glider till när vi själva scrollar den, annars -1
    var inmatning = -Infinity;   // när användaren senast rörde raden (hjulet åt sidan, tryck eller tangent)

    function glid() { return minska && minska.matches ? "auto" : "smooth"; }
    function vilar() { return vila.utanfor || vila.mus || vila.fokus || vila.dold; }

    function stoppa() {
      if (timer === null) return;
      window.clearTimeout(timer);
      timer = null;
      kvar = Math.max(0, slut - Date.now());
    }

    // Attributen ändras bara när de behöver (rita() körs vid varje scroll av raden).
    function satt(e, namn, varde) {
      if (varde === null) {
        if (e.hasAttribute(namn)) e.removeAttribute(namn);
      } else if (e.getAttribute(namn) !== varde) {
        e.setAttribute(namn, varde);
      }
    }

    function rita() {
      satt(styr, "data-lage", lage);
      satt(styr, "data-vilar", lage === "spelar" && vilar() ? "" : null);
      satt(knapp, "aria-label", knapp.getAttribute(lage === "spelar" ? "data-pausa" : "data-spela"));
      prickar.forEach(function (p, i) { satt(p, "aria-current", i === aktiv ? "true" : null); });
    }

    function uppdatera() {
      if (lage !== "spelar" || vilar()) stoppa();
      else if (timer === null) {
        slut = Date.now() + kvar;
        timer = window.setTimeout(tick, kvar);
      }
      rita();
    }

    // Där raden står när kort i är först (det sista kortet når bara slutet av raden).
    function lageFor(i) {
      var max = rad.scrollWidth - rad.clientWidth;
      return Math.max(0, Math.min(max, kort[i].offsetLeft - kort[0].offsetLeft));
    }

    function narmast() {
      if (rad.scrollLeft >= rad.scrollWidth - rad.clientWidth - 2) return kort.length - 1;
      var basta = 0;
      var avstand = Infinity;
      kort.forEach(function (_, i) {
        var d = Math.abs(lageFor(i) - rad.scrollLeft);
        if (d < avstand) { avstand = d; basta = i; }
      });
      return basta;
    }

    function scrollaTill(i) {
      var till = lageFor(i);
      if (Math.abs(rad.scrollLeft - till) <= 1) return;
      mal = till;
      rad.scrollTo({ left: till, behavior: glid() });
    }

    function ga(i) {
      if (i !== aktiv) {
        stoppa();
        kvar = TID;
        aktiv = i;
      }
      scrollaTill(i);
      uppdatera();
    }

    function tick() {
      timer = null;
      kvar = TID;
      if (aktiv >= kort.length - 1) {
        lage = "stopp";
        uppdatera();
        return;
      }
      ga(aktiv + 1);
    }

    rad.addEventListener("scroll", function () {
      if (mal >= 0) {
        if (Math.abs(rad.scrollLeft - mal) <= 2) mal = -1;
        return;
      }
      var i = narmast();
      if (Date.now() - inmatning < 1000 && lage === "spelar") lage = "pausad";   // man scrollar raden själv
      if (i !== aktiv) {
        stoppa();
        kvar = TID;
        aktiv = i;
      }
      uppdatera();
    }, { passive: true });
    rad.addEventListener("scrollend", function () { mal = -1; });

    // Användaren rör raden: glider raden just då till ett kort avbryts det, så att användaren alltid vinner.
    function rord() {
      inmatning = Date.now();
      if (mal < 0) return;
      mal = -1;
      rad.scrollTo({ left: rad.scrollLeft, behavior: "auto" });
    }
    rad.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) rord(); }, { passive: true });
    rad.addEventListener("touchstart", rord, { passive: true });
    rad.addEventListener("pointerdown", rord);
    rad.addEventListener("keydown", function (e) {
      if (/^(Arrow|Page|Home|End)/.test(e.key) || e.key === " ") rord();
    });

    rad.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      vila.mus = true;
      uppdatera();
    });
    rad.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      vila.mus = false;
      uppdatera();
    });

    // Tangentbordets fokus (inte ett musklick) i raden eller på en prick. Play/paus-knappen räknas inte: den som trycker
    // "Spela" vill att korten byts.
    function iRaden(e) { return !!e && (rad.contains(e) || prickar.indexOf(e) >= 0); }
    function fokusIn(e) {
      if (!e.target.matches || !e.target.matches(":focus-visible")) return;
      vila.fokus = true;
      uppdatera();
    }
    function fokusUt(e) {
      if (iRaden(e.relatedTarget)) return;
      vila.fokus = false;
      uppdatera();
    }
    [rad].concat(prickar).forEach(function (e) {
      e.addEventListener("focusin", fokusIn);
      e.addEventListener("focusout", fokusUt);
    });

    prickar.forEach(function (p, i) {
      p.addEventListener("click", function () { ga(i); });
    });

    knapp.addEventListener("click", function () {
      if (lage === "spelar") {
        lage = "pausad";
        uppdatera();
        return;
      }
      var borjaOm = lage === "stopp" && aktiv >= kort.length - 1;
      lage = "spelar";
      if (borjaOm) ga(0);
      else uppdatera();
    });

    new window.IntersectionObserver(function (poster) {
      var p = poster[poster.length - 1];
      vila.utanfor = !(p.isIntersecting && p.intersectionRatio >= 0.5);
      uppdatera();
    }, { threshold: [0, 0.5, 1] }).observe(rad);
    document.addEventListener("visibilitychange", function () {
      vila.dold = document.hidden;
      uppdatera();
    });
    if (minska && minska.addEventListener) {
      minska.addEventListener("change", function (e) {
        if (!e.matches || lage !== "spelar") return;
        lage = "stopp";
        uppdatera();
      });
    }

    styr.hidden = false;
    uppdatera();
  }

  // --- Menyn för mobilen: stängs när man väljer en länk eller trycker Esc -------------------------------------------
  function menyn() {
    var fall = document.querySelector("details.meny-fall");
    if (!fall) return;
    alla("a", fall).forEach(function (a) {
      a.addEventListener("click", function () { fall.open = false; });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !fall.open) return;
      fall.open = false;
      var knapp = fall.querySelector("summary");
      if (knapp) knapp.focus();
    });
  }

  hojdpunkter();
  menyn();

  // --- Rörelsen (GSAP) ---------------------------------------------------------------------------------------------
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger || !window.matchMedia) return;   // skripten laddades inte: sidan är hel ändå
  gsap.registerPlugin(ScrollTrigger);

  var MJUK = "power2.out";
  var DATOR = "(min-width: 900px)";
  // Korten tonas in och glider bara på större skärmar (granskningen av 3c och 3e). På mobilen står de direkt.
  var GLID = "(min-width: 761px)";
  // Rubrikerna och korten som tonas upp när de kommer in i bild, i sidans ordning. Stegen i "Så funkar det" bara när
  // de är vanliga block (inte i det fasta läget, där de styrs av stegen()).
  var KORT = ["#vetenskap h2", "#vetenskap .kallkort.stort .kort-text", ".avsnitt-huvud > *", ".appkort", ".vag",
              ".pristabell tr", ".pris-moms", ".pris-not", ".merch-text > *", ".merch-sak", ".fragor-text > *",
              ".fragor-lista", ".varderingar"];
  // Stegen som inte är aktiva tonas ned så mycket att texten ändå klarar AA (rubriken är stor text, 3:1; texten 4,5:1).
  var NEDTONAD = { rubrik: 0.55, text: 0.84 };

  // Har webbläsaren redan ritat sidan? Då har man sett det som syns nu, och det får inte gömmas igen.
  var ritad = (function () {
    try {
      return performance.getEntriesByType("paint").length > 0;
    } catch (e) {
      return false;
    }
  })();

  function synligNu(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  function farGommas(el) {
    return !(ritad && synligNu(el));
  }

  // Banans linjer ritas in: varje cirkel får ett streck som är en halv cirkel och börjar på den nedre halvan (som inte
  // syns). När cirkeln vrids ett halvt varv moturs växer strecket fram över bågen. Sedan tas allt bort igen, och
  // cirklarna är som i html:en.
  function ritaBanan() {
    var linjer = alla("#topp .ringar > g > circle");
    if (!linjer.length || !farGommas(linjer[0])) return;
    linjer.forEach(function (cirkel) {
      var halv = Math.PI * cirkel.r.baseVal.value;
      gsap.set(cirkel, { strokeDasharray: halv + " " + halv });
    });
    gsap.fromTo(linjer, { rotation: 0 }, {
      rotation: -180, transformOrigin: "50% 50%", duration: 0.9, ease: "power2.inOut", stagger: 0.03, delay: 0.1,
      onComplete: function () {
        gsap.set(linjer, { clearProps: "all" });
        linjer.forEach(stadaCirkel);
      }
    });
  }

  // GSAP lägger transform-origin, transform och data-svg-origin på svg-element. Allt tas bort, så att cirklarna är
  // exakt som i html:en (testerna hemsida_rorelse_klar och hemsida_rorelse_minska).
  function stadaCirkel(cirkel) {
    cirkel.style.removeProperty("transform-origin");
    cirkel.style.removeProperty("stroke-dasharray");
    cirkel.removeAttribute("transform");
    cirkel.removeAttribute("data-svg-origin");
  }

  // När rörelsen stängs av återställer GSAP banans animation och lägger då tillbaka en transform på cirklarna. Den tas
  // bort efter att GSAP är klar (nästa bild).
  function rensaBanan() {
    var linjer = alla("#topp .ringar > g > circle");
    window.requestAnimationFrame(function () { linjer.forEach(stadaCirkel); });
  }

  // Solfjädern (uppgift 3f: en bild från Blender med de tre telefonerna): på datorn lyfter den 40 px och växer från
  // 97 % när sidan laddas. Den tonas aldrig (den syns direkt, ingen fördröjd LCP), och på mobilen står den still.
  function solfjader(medGlid) {
    var fjader = document.querySelector("#topp .fjader");
    if (!fjader || !medGlid || !farGommas(fjader)) return;
    gsap.from(fjader, { y: 40, scale: 0.97, duration: 1, ease: "power3.out", delay: 0.15, clearProps: "all" });
  }

  // På datorn följer telefonerna scrollen lite när man scrollar förbi toppen (skärmen inuti, så att det inte krockar
  // med lyftet när sidan laddas).
  function solfjaderDjup() {
    var skarm = document.querySelector("#topp .fjader-skarm");
    if (!skarm) return;
    gsap.to(skarm, { y: -36, ease: "none", scrollTrigger: { trigger: "#topp", start: "top top", end: "bottom top", scrub: true } });
  }

  // När rörelsen stängs av (till exempel "Minska rörelse" mitt i besöket) får telefonerna inte bli kvar förskjutna.
  // Det görs efter att GSAP har återställt sina animationer (nästa bild), så att inget läggs tillbaka efteråt.
  function rensaTelefonerna() {
    var lista = alla("#topp .fjader, #topp .fjader-skarm");
    window.requestAnimationFrame(function () { gsap.set(lista, { clearProps: "all" }); });
  }

  // "Så funkar det" på datorn: bilden står still och föremålet byts mellan stegen. Ger en städfunktion.
  function stegen() {
    var avsnitt = document.getElementById("sa-funkar-det");
    var steg = alla("#sa-funkar-det .steg");
    var lista = avsnitt && avsnitt.querySelector(".steg-lista");
    if (!avsnitt || !lista || steg.length < 2) return null;
    var hamta = function (valjare) { return steg.map(function (s) { return s.querySelector(valjare); }); };
    var rubriker = hamta(".steg-innehall h3");
    var stycken = hamta(".steg-innehall p");
    // Ytorna med föremålen (uppgift 3h; .skarm sedan 3f). Figurerna ligger på samma plats och står still.
    var skarmar = hamta(".skarm").filter(Boolean);
    var texter = hamta(".steg-text");
    var allt = rubriker.concat(stycken, skarmar).filter(Boolean);
    avsnitt.classList.add("fast");
    var aktiv = -1;
    var skarmByte = null;

    // Föremålen tonas över i varandra (uppgift 3h): det nya tonas in och växer från 96 %, de andra tonas bort samtidigt.
    // Föremålen har olika form, så det finns inget hål att täcka som med ramen i 3f. När bytet är klart har bara det
    // nya stegets föremål opacitet 1 (och ingen skala kvar).
    function bytSkarm(i, direkt) {
      if (skarmByte) skarmByte.kill();
      skarmByte = null;
      gsap.killTweensOf(skarmar);
      var andra = skarmar.filter(function (s, j) { return j !== i; });
      if (direkt) {
        gsap.set(andra, { opacity: 0, scale: 1 });
        gsap.set(skarmar[i], { opacity: 1, scale: 1 });
        return;
      }
      skarmByte = gsap.timeline({ onComplete: function () { skarmByte = null; } });
      skarmByte.to(andra, { opacity: 0, duration: 0.35, ease: "power2.out" }, 0);
      skarmByte.fromTo(skarmar[i], { opacity: Number(gsap.getProperty(skarmar[i], "opacity")), scale: 0.96 },
                       { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }, 0);
    }

    function visa(i, direkt) {
      if (i === aktiv) return;
      aktiv = i;
      steg.forEach(function (_, j) {
        var pa = j === i;
        var tid = direkt ? 0 : 1;
        if (rubriker[j]) gsap.to(rubriker[j], { opacity: pa ? 1 : NEDTONAD.rubrik, duration: 0.35 * tid, ease: MJUK, overwrite: true });
        if (stycken[j]) gsap.to(stycken[j], { opacity: pa ? 1 : NEDTONAD.text, duration: 0.35 * tid, ease: MJUK, overwrite: true });
      });
      if (skarmar[i]) bytSkarm(i, direkt);
    }

    function slapp() {
      aktiv = -1;
      if (skarmByte) skarmByte.kill();
      skarmByte = null;
      gsap.killTweensOf(allt);
      gsap.set(allt, { clearProps: "all" });
    }

    // Steget där tangentbordets fokus står, om det syns på skärmen (annars -1). Då följer stegen fokus i stället för
    // scrollen, tills man scrollar bort det fokuserade.
    function fokusSteg() {
      var e = document.activeElement;
      if (!e || e === document.body) return -1;
      var r = e.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= window.innerHeight) return -1;
      for (var j = 0; j < texter.length; j++) if (texter[j] && texter[j].contains(e)) return j;
      return -1;
    }

    // Steget vars text står mitt på skärmen (samma regel som punkterna "top center" till "bottom center" nedan), annars
    // det vars text står närmast mitten (när man kommer in i avsnittet eller laddar om mitt i det).
    function narmast() {
      var mitt = window.innerHeight / 2;
      var basta = 0;
      var avstand = Infinity;
      for (var j = 0; j < texter.length; j++) {
        var r = texter[j].getBoundingClientRect();
        if (r.top <= mitt && mitt < r.bottom) return j;
        var d = Math.abs(r.top + r.height / 2 - mitt);
        if (d < avstand) { avstand = d; basta = j; }
      }
      return basta;
    }

    function valt() {
      var f = fokusSteg();
      return f >= 0 ? f : narmast();
    }

    // onUpdate (granskningen av 3e): står fokus kvar i ett steg som har scrollats bort från skärmen (man tabbade dit och
    // scrollade sedan med mushjulet), väljs steget mitt på skärmen. visa() gör inget om steget redan är aktivt.
    var hela = ScrollTrigger.create({
      trigger: lista, start: "top bottom", end: "bottom top",
      onToggle: function (st) {
        if (st.isActive) visa(valt(), true);
        else slapp();
      },
      onUpdate: function (st) {
        if (st.isActive && fokusSteg() < 0) visa(narmast());
      }
    });
    texter.forEach(function (t, j) {
      ScrollTrigger.create({
        trigger: t, start: "top center", end: "bottom center",
        onToggle: function (st) { if (st.isActive && hela.isActive && fokusSteg() < 0) visa(j); }
      });
    });
    if (hela.isActive) visa(valt(), true);

    // Fokus in i ett steg gör det aktivt. Lämnar fokus stegen, väljs steget mitt på skärmen igen.
    function fokusIn(e) {
      for (var j = 0; j < texter.length; j++) {
        if (texter[j] && texter[j].contains(e.target)) { visa(j); return; }
      }
    }
    function fokusUt(e) {
      if (!hela.isActive) return;
      if (e.relatedTarget && texter.some(function (t) { return t && t.contains(e.relatedTarget); })) return;
      window.requestAnimationFrame(function () { if (hela.isActive && fokusSteg() < 0) visa(narmast()); });
    }
    avsnitt.addEventListener("focusin", fokusIn);
    avsnitt.addEventListener("focusout", fokusUt);

    return function () {
      avsnitt.removeEventListener("focusin", fokusIn);
      avsnitt.removeEventListener("focusout", fokusUt);
      avsnitt.classList.remove("fast");
      slapp();
      window.requestAnimationFrame(slapp);
    };
  }

  // Rubriker och kort tonas upp och glider 16 px när de kommer in i bild. Körs bara från 761 px (se mm.add nedan).
  // Flyttas fokus in i ett kort som inte har kommit in än (Tab), syns det direkt.
  function inIBild(fastaSteg) {
    var kort = alla(KORT.concat(fastaSteg ? [] : [".steg"]).join(", ")).filter(farGommas);
    if (!kort.length) return null;
    var visade = [];
    gsap.set(kort, { opacity: 0, y: 16 });
    ScrollTrigger.batch(kort, {
      start: "clamp(top 88%)", once: true, interval: 0.1, batchMax: 6,
      onEnter: visa
    });
    function visa(grupp) {
      grupp.filter(function (el) { return visade.indexOf(el) < 0; }).forEach(function (el, i) {
        visade.push(el);
        gsap.to(el, { opacity: 1, y: 0, duration: 0.5, ease: MJUK, delay: i * 0.08, clearProps: "all" });
      });
    }
    // Det som redan syns när sidan laddas (rubriken överst på integritets- och kontaktsidan, uppgift L1) tonas in
    // direkt. clamp() lägger starten på 0 för det som står högst upp, och då startar ScrollTrigger det först när man
    // scrollar, så att rubriken annars var osynlig tills dess.
    window.requestAnimationFrame(function () { visa(kort.filter(synligNu)); });
    function fokus(e) {
      kort.forEach(function (el) {
        if (visade.indexOf(el) >= 0 || !el.contains(e.target)) return;
        visade.push(el);
        gsap.killTweensOf(el);
        gsap.set(el, { opacity: 1, y: 0, clearProps: "all" });
      });
    }
    document.addEventListener("focusin", fokus);
    return function () { document.removeEventListener("focusin", fokus); };
  }

  // 38 % räknas upp från 0 när siffran syns. Bara siffran i span:en med aria-hidden byts, så att en skärmläsare hela
  // tiden läser den fasta texten "38 %" i den visuellt dolda span:en bredvid (mallar._kallkort). Efteråt står siffran
  // exakt som i html:en.
  function raknaUpp() {
    var siffra = document.querySelector('#vetenskap .kallkort.stort .siffra [aria-hidden="true"]');
    var nod = siffra && siffra.firstChild;
    var delar = nod && nod.nodeType === 3 && /^(\D*)(\d+)(\D*)$/.exec(nod.data);
    if (!delar || !farGommas(siffra.parentNode)) return null;
    var original = nod.data;
    var mal = parseInt(delar[2], 10);
    var tal = { varde: 0 };
    var tween = null;
    ScrollTrigger.create({
      trigger: siffra.parentNode, start: "clamp(top 85%)", once: true,
      onEnter: function () {
        nod.data = delar[1] + "0" + delar[3];
        tween = gsap.to(tal, {
          varde: mal, duration: 1.2, ease: "power2.out", delay: 0.1,
          onUpdate: function () { nod.data = delar[1] + Math.round(tal.varde) + delar[3]; },
          onComplete: function () { nod.data = original; }
        });
      }
    });
    return function () {
      if (tween) tween.kill();
      nod.data = original;
    };
  }

  // "Läs mer" och frågorna: texten glider fram när de öppnas och tonas bort innan de stängs. Klickar man igen medan
  // den stängs blir den öppen. <details> sköter själv tangentbordet (Enter och mellanslag ger ett klick).
  function oppnaOchStang() {
    var stada = [];
    alla("main details.las-mer, #fragor details").forEach(function (d) {
      var knapp = d.querySelector(":scope > summary");
      var text = alla(":scope > :not(summary)", d);
      if (!knapp || !text.length) return;
      var stanger = null;

      function oppnad() {
        if (!d.open || stanger) return;
        gsap.fromTo(text, { opacity: 0, y: -6 },
                    { opacity: 1, y: 0, duration: 0.32, ease: "power3.out", overwrite: true, clearProps: "all" });
        ScrollTrigger.refresh();
      }

      function klick(e) {
        if (stanger) {   // klick medan den stängs: den blir öppen igen
          e.preventDefault();
          stanger.kill();
          stanger = null;
          gsap.to(text, { opacity: 1, y: 0, duration: 0.2, ease: MJUK, overwrite: true, clearProps: "all" });
          return;
        }
        if (!d.open) return;   // den öppnas: webbläsaren öppnar, och "toggle" tar fram texten
        e.preventDefault();
        stanger = gsap.to(text, {
          opacity: 0, y: -4, duration: 0.16, ease: MJUK, overwrite: true,
          onComplete: function () {
            stanger = null;
            d.open = false;
            gsap.set(text, { clearProps: "all" });
            ScrollTrigger.refresh();
          }
        });
      }

      d.addEventListener("toggle", oppnad);
      knapp.addEventListener("click", klick);
      stada.push(function () {
        d.removeEventListener("toggle", oppnad);
        knapp.removeEventListener("click", klick);
        if (stanger) {
          stanger.kill();
          stanger = null;
          d.open = false;
        }
      });
    });
    return function () { stada.forEach(function (f) { f(); }); };
  }

  // All rörelse i ett matchMedia-anrop. Ändras ett villkor (till exempel "Minska rörelse" mitt i besöket, eller fönstret
  // dras förbi 761 eller 900 px) städas allt bort och körs igen med de nya villkoren. Stegens fasta läge sätts först,
  // eftersom det ändrar sidans höjd och de andra ScrollTrigger-punkterna räknas efter det.
  var mm = gsap.matchMedia();
  mm.add({ rorelse: "(prefers-reduced-motion: no-preference)", dator: DATOR, glid: GLID }, function (ctx) {
    var c = ctx.conditions;
    if (!c.rorelse) return undefined;
    var stada = [];
    if (c.dator) stada.push(stegen());
    ritaBanan();
    solfjader(c.dator);
    if (c.dator) solfjaderDjup();
    // Korten tonas in bara från 761 px. På mobilen står de direkt (granskningen av 3e: 41 ScrollTrigger-punkter vid
    // start gjorde att var fjärde bild tog över 20 ms på en långsam telefon).
    if (c.glid) stada.push(inIBild(c.dator));
    stada.push(raknaUpp(), oppnaOchStang(), rensaTelefonerna, rensaBanan);
    return function () { stada.forEach(function (f) { if (f) f(); }); };
  });
})();
