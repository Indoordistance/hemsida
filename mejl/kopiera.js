/* Knappen Kopiera i mejlet med koden (Simon 22 dec 2026). Ett mejl kan inte kopiera själv, så knappen öppnar den här sidan.
   Adressen är kopiera.html#482913-sv. Det som står efter # skickas aldrig till någon server, och här tas det bort ur adressen
   direkt, så att koden inte blir kvar i historiken. Inget sparas och inget skickas. Bara sex siffror godtas. */
(function () {
  "use strict";
  var TEXTER = {
    sv: { titel: "Din kod", knapp: "Kopiera", text: "Tryck på knappen för att kopiera koden.", klar: "Koden är kopierad", sen: "Gå tillbaka till appen och klistra in den.", igen: "Kopiera igen",
          fel: "Det gick inte att kopiera. Håll in koden i stället.", ingen: "Här finns ingen kod", ingenText: "Öppna mejlet igen och tryck på Kopiera." },
    en: { titel: "Your code", knapp: "Copy", text: "Press the button to copy the code.", klar: "The code is copied", sen: "Go back to the app and paste it.", igen: "Copy again",
          fel: "We couldn’t copy it. Press and hold the code instead.", ingen: "There’s no code here", ingenText: "Open the email again and press Copy." },
    es: { titel: "Tu código", knapp: "Copiar", text: "Pulsa el botón para copiar el código.", klar: "Código copiado", sen: "Vuelve a la app y pégalo.", igen: "Copiar otra vez",
          fel: "No se ha podido copiar. Mantén pulsado el código.", ingen: "Aquí no hay ningún código", ingenText: "Abre el correo otra vez y pulsa Copiar." },
    fr: { titel: "Ton code", knapp: "Copier", text: "Appuie sur le bouton pour copier le code.", klar: "Le code est copié", sen: "Retourne dans l’app et colle-le.", igen: "Copier à nouveau",
          fel: "Impossible de copier. Appuie longuement sur le code.", ingen: "Il n’y a pas de code ici", ingenText: "Ouvre à nouveau l’e-mail et appuie sur Copier." },
    de: { titel: "Dein Code", knapp: "Kopieren", text: "Tippe auf den Knopf, um den Code zu kopieren.", klar: "Der Code ist kopiert", sen: "Geh zurück zur App und füge ihn ein.", igen: "Noch einmal kopieren",
          fel: "Kopieren hat nicht geklappt. Halte den Code gedrückt.", ingen: "Hier ist kein Code", ingenText: "Öffne die E-Mail noch einmal und tippe auf Kopieren." },
    pt: { titel: "Seu código", knapp: "Copiar", text: "Toque no botão para copiar o código.", klar: "Código copiado", sen: "Volte ao app e cole o código.", igen: "Copiar de novo",
          fel: "Não foi possível copiar. Toque no código e segure.", ingen: "Não há nenhum código aqui", ingenText: "Abra o e-mail de novo e toque em Copiar." },
    ja: { titel: "コード", knapp: "コピー", text: "ボタンを押すとコードをコピーできます。", klar: "コードをコピーしました", sen: "アプリに戻って貼り付けてください。", igen: "もう一度コピー",
          fel: "コピーできませんでした。コードを長押ししてください。", ingen: "コードがありません", ingenText: "メールをもう一度開いて「コピー」を押してください。" },
    it: { titel: "Il tuo codice", knapp: "Copia", text: "Premi il pulsante per copiare il codice.", klar: "Codice copiato", sen: "Torna all’app e incollalo.", igen: "Copia di nuovo",
          fel: "Non è stato possibile copiare. Tieni premuto il codice.", ingen: "Qui non c’è nessun codice", ingenText: "Apri di nuovo l’e-mail e premi Copia." }
  };
  var id = function (namn) { return document.getElementById(namn); };
  var rubrik = id("rubrik"), rutan = id("kod"), text = id("text"), knapp = id("kopiera");
  var kod = "", t = TEXTER.sv;

  function visa(titel, rad, etikett) {
    rubrik.textContent = document.title = titel;
    text.textContent = rad;
    knapp.textContent = etikett;
  }
  function kopiera(nar_det_inte_gar) {
    var klart = function () { visa(t.klar, t.sen, t.igen); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(kod).then(klart, nar_det_inte_gar);
    else nar_det_inte_gar();
  }
  function starta() {
    var m = /^#(\d{6})(?:-([a-z]{2}))?$/.exec(location.hash);
    if (!m && kod) return;
    var sprak = m && m[2] || (navigator.language || "sv").slice(0, 2);
    if (!Object.prototype.hasOwnProperty.call(TEXTER, sprak)) sprak = m ? "sv" : "en";
    t = TEXTER[sprak];
    document.documentElement.lang = sprak;
    kod = m ? m[1] : "";
    rutan.textContent = kod;
    rutan.hidden = knapp.hidden = !kod;
    if (!kod) return visa(t.ingen, t.ingenText, "");
    history.replaceState(null, "", location.pathname);
    visa(t.titel, t.text, t.knapp);
    kopiera(function () {});   // en del webbläsare kopierar direkt, i andra behövs ett tryck på knappen
  }
  knapp.addEventListener("click", function () { kopiera(function () { text.textContent = t.fel; }); });
  addEventListener("hashchange", starta);
  starta();
})();
