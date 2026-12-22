// Väntelistan och kontaktformuläret (Simon 3 dec 2026: "ett mycket bättre system för väntelistan och kontakt ... nu
// känns det för oteknologiskt").
//
// Formulären finns i html:en men är dolda (hidden) tills det här skriptet visar dem. Utan JavaScript syns i stället
// mejllänken, som förut. Skriptet skickar till Supabase (EU) genom funktionerna i supabase/003_vantelista_och_kontakt.sql:
//   stall_pa_vantelistan  → status, och när det gick: kod, plats och antal
//   vantelista_status     → platsen för den som öppnar sin egen länk (?plats=<kod>)
//   skicka_kontakt        → status
//   skicka_omdome         → status (supabase/008_omdomen.sql)
// Adressen och den publika nyckeln står i formulärets data-url och data-nyckel (ur hemsida/fakta.py). Nyckeln skickas
// bara som apikey, aldrig som Authorization. Ingen innerHTML: all text sätts med textContent, och texterna kommer från
// data-attribut som mallen har escapat. Inget sparas i webbläsaren.
(function () {
  "use strict";

  var KOD = /^[0-9a-f]{12}$/;
  // Samma regel för e-post som i databasen (003_vantelista_och_kontakt.sql), och samma längd (6–254 tecken).
  // Webbläsarens egen kontroll (type=email) godtar inte å, ä och ö före @, men databasen gör det (4 dec).
  var EPOST = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function epostOk(varde) { return varde.length >= 6 && varde.length <= 254 && EPOST.test(varde); }
  var TIDSGRANS_MS = 12000;

  function rpc(form, funktion, data) {
    var styr = "AbortController" in window ? new AbortController() : null;
    var timer = styr ? setTimeout(function () { styr.abort(); }, TIDSGRANS_MS) : null;
    return fetch(form.getAttribute("data-url") + "/rest/v1/rpc/" + funktion, {
      method: "POST",
      headers: { "apikey": form.getAttribute("data-nyckel"), "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: styr ? styr.signal : undefined,
      credentials: "omit",
      referrerPolicy: "no-referrer"
    }).then(function (svar) {
      if (timer) clearTimeout(timer);
      if (svar.status === 429) return { status: "for_manga" };
      if (!svar.ok) return { status: "fel_server" };
      return svar.json().catch(function () { return { status: "fel_server" }; });
    }, function () {
      if (timer) clearTimeout(timer);
      return { status: "fel_natet" };
    });
  }

  function text(el, namn, varden) {
    var rad = el.getAttribute("data-text-" + namn) || "";
    Object.keys(varden || {}).forEach(function (k) { rad = rad.split("{" + k + "}").join(varden[k]); });
    return rad;
  }

  function tal(varde) {
    try {
      return new Intl.NumberFormat(document.documentElement.lang || "sv").format(varde);
    } catch (e) {
      return String(varde);
    }
  }

  function visaStatus(form, rad, fel) {
    var s = form.querySelector("[data-status]");
    s.textContent = rad;
    s.classList.toggle("fel", !!fel);
  }

  // Knappen visar "Skickar …" och kan inte tryckas igen förrän svaret har kommit (dubbeltryck skickar en gång).
  function upptagen(form, ja) {
    var knapp = form.querySelector("button[type=submit]");
    if (!knapp.hasAttribute("data-vila")) knapp.setAttribute("data-vila", knapp.textContent);
    knapp.disabled = ja;
    knapp.setAttribute("aria-busy", ja ? "true" : "false");
    knapp.textContent = ja ? text(form, "skickar") : knapp.getAttribute("data-vila");
    form.setAttribute("data-upptagen", ja ? "ja" : "nej");
  }

  function lankMed(param, kod) {
    return location.origin + location.pathname + "?" + param + "=" + kod + "#vantelista";
  }

  // --- Väntelistan -------------------------------------------------------------------------------------------------
  function visaPlats(rutan, form, svar, kod) {
    rutan.querySelector("[data-plats]").textContent =
      text(form, "plats", { plats: tal(svar.plats), antal: tal(svar.antal) });
    if (kod) {
      rutan.querySelector("[data-inbjudan]").value = lankMed("inbjuden", kod);
      rutan.querySelector("[data-egen]").textContent = lankMed("plats", kod);
      rutan.querySelector("[data-egen]").setAttribute("href", lankMed("plats", kod));
    }
    var antal = rutan.querySelector("[data-inbjudna]");
    if (antal) antal.textContent = typeof svar.inbjudna === "number" ? text(form, "inbjudna", { antal: tal(svar.inbjudna) }) : "";
    form.hidden = true;
    rutan.hidden = false;
    var rubrik = rutan.querySelector("h3");
    rubrik.focus();
  }

  function vantelistan(form) {
    var rutan = document.querySelector("[data-vl-klar]");
    var reserv = document.querySelector("[data-vl-reserv]");
    if (!rutan) return;
    form.hidden = false;
    if (reserv) reserv.hidden = true;
    var params = new URLSearchParams(location.search);
    var inbjuden = params.get("inbjuden");
    if (inbjuden && KOD.test(inbjuden)) {
      form.elements.inbjuden.value = inbjuden;
      var notis = form.querySelector("[data-inbjuden-notis]");
      if (notis) notis.hidden = false;
    }
    var egen = params.get("plats");
    if (egen && KOD.test(egen)) {
      rpc(form, "vantelista_status", { p_kod: egen }).then(function (svar) {
        if (svar && svar.status === "ok") visaPlats(rutan, form, svar, egen);
      });
    }

    var kopiera = rutan.querySelector("[data-kopiera]");
    kopiera.addEventListener("click", function () {
      var falt = rutan.querySelector("[data-inbjudan]");
      var klart = function () { kopiera.textContent = text(form, "kopierad"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(falt.value).then(klart, function () { falt.select(); });
      } else {
        falt.select();
      }
    });
    var dela = rutan.querySelector("[data-dela]");
    if (navigator.share) {
      dela.hidden = false;
      dela.addEventListener("click", function () {
        navigator.share({ title: document.title, text: text(form, "dela"),
                          url: rutan.querySelector("[data-inbjudan]").value }).catch(function () {});
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.getAttribute("data-upptagen") === "ja") return;
      var epost = form.elements.epost.value.trim();
      var roll = (form.querySelector("input[name=roll]:checked") || {}).value || "";
      if (!epostOk(epost)) {
        visaStatus(form, text(form, "fel_epost"), true);
        form.elements.epost.focus();
        return;
      }
      if (!roll) {
        visaStatus(form, text(form, "fel_roll"), true);
        form.querySelector("input[name=roll]").focus();
        return;
      }
      upptagen(form, true);
      visaStatus(form, "", false);
      rpc(form, "stall_pa_vantelistan", {
        p_epost: epost, p_roll: roll, p_klubb: form.elements.klubb.value.trim() || null,
        p_sprak: document.documentElement.lang || "sv", p_inbjuden: form.elements.inbjuden.value || null,
        p_falla: form.elements.hemsida.value
      }).then(function (svar) {
        upptagen(form, false);
        var status = (svar && svar.status) || "fel_server";
        if (status === "ok" && svar.kod && KOD.test(svar.kod)) {
          visaPlats(rutan, form, svar, svar.kod);
        } else if (status === "ok") {
          visaStatus(form, text(form, "klar"), false);   // fällan: inget visas om koden
        } else {
          visaStatus(form, text(form, status) || text(form, "fel_server"), true);
        }
      });
    });
  }

  // --- Kontaktformuläret --------------------------------------------------------------------------------------------
  function kontakt(form) {
    var reserv = document.querySelector("[data-kf-reserv]");
    form.hidden = false;
    if (reserv) reserv.hidden = true;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.getAttribute("data-upptagen") === "ja") return;
      var f = form.elements;
      if (!f.namn.value.trim()) { visaStatus(form, text(form, "fel_namn"), true); f.namn.focus(); return; }
      if (!epostOk(f.epost.value.trim())) {
        visaStatus(form, text(form, "fel_epost"), true); f.epost.focus(); return;
      }
      if (f.meddelande.value.trim().length < 2) {
        visaStatus(form, text(form, "fel_meddelande"), true); f.meddelande.focus(); return;
      }
      upptagen(form, true);
      visaStatus(form, "", false);
      rpc(form, "skicka_kontakt", {
        p_namn: f.namn.value.trim(), p_epost: f.epost.value.trim(), p_amne: f.amne.value,
        p_meddelande: f.meddelande.value.trim(), p_sprak: document.documentElement.lang || "sv",
        p_falla: f.hemsida.value
      }).then(function (svar) {
        upptagen(form, false);
        var status = (svar && svar.status) || "fel_server";
        if (status === "ok") {
          form.reset();
          visaStatus(form, text(form, "klar"), false);
        } else {
          visaStatus(form, text(form, status) || text(form, "fel_server"), true);
        }
      });
    });
  }

  // --- Omdömet under provtelefonen (Simon 21 dec 2026) --------------------------------------------------------------
  // Stjärnorna krävs, rutorna är frivilliga. Helt anonymt: bara betyget, texterna och språket skickas.
  function omdome(form) {
    form.hidden = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.getAttribute("data-upptagen") === "ja") return;
      var f = form.elements;
      var betyg = form.querySelector("input[name=betyg]:checked");
      if (!betyg) {
        visaStatus(form, text(form, "fel_betyg"), true);
        form.querySelector("input[name=betyg]").focus();
        return;
      }
      upptagen(form, true);
      visaStatus(form, "", false);
      rpc(form, "skicka_omdome", {
        p_betyg: Number(betyg.value), p_bra: f.bra.value.trim(), p_battre: f.battre.value.trim(),
        p_sprak: document.documentElement.lang || "sv", p_falla: f.hemsida.value
      }).then(function (svar) {
        upptagen(form, false);
        var status = (svar && svar.status) || "fel_server";
        if (status === "ok") {
          form.reset();
          visaStatus(form, text(form, "klar"), false);
        } else {
          visaStatus(form, text(form, status) || text(form, "fel_server"), true);
        }
      });
    });
  }

  var vl = document.querySelector("form[data-vantelista]");
  if (vl) vantelistan(vl);
  var kf = document.querySelector("form[data-kontakt]");
  if (kf) kontakt(kf);
  var om = document.querySelector("form[data-omdome]");
  if (om) omdome(om);
})();
