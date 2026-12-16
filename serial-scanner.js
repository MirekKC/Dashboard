/*
  DOMÁCÍ HLÍDAÈ
  Rozpoznávání sériových èísel z fotografie

  Spoleèný soubor pro:
  - Detail majetku
  - Pøidání nového majetku
*/

(() => {
  "use strict";

  const OCR_URL =
    "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

  let ocrLoader = null;

  // Naètení knihovny pro rozpoznávání textu
  function loadOCR() {

    if (
      window.Tesseract &&
      typeof window.Tesseract.recognize === "function"
    ) {
      return Promise.resolve(window.Tesseract);
    }

    if (ocrLoader) {
      return ocrLoader;
    }

    ocrLoader = new Promise((resolve, reject) => {

      const script = document.createElement("script");

      script.src = OCR_URL;
      script.async = true;

      script.onload = () => {

        if (
          window.Tesseract &&
          typeof window.Tesseract.recognize === "function"
        ) {
          resolve(window.Tesseract);
        } else {
          reject(
            new Error("Knihovna OCR se nenaèetla správnì.")
          );
        }

      };

      script.onerror = () => {
        reject(
          new Error("Nepodaøilo se naèíst knihovnu OCR.")
        );
      };

      document.head.appendChild(script);

    }).catch(error => {
      ocrLoader = null;
      throw error;
    });

    return ocrLoader;
  }


  // Inicializace tlaèítka fotoaparátu
  function initScanner(buttonId, inputId) {

    const button = document.getElementById(buttonId);
    const input = document.getElementById(inputId);

    if (!button || !input) {
      return;
    }

    // Skryté pole pro výbìr fotografie
    const picker = document.createElement("input");

    picker.type = "file";
    picker.accept = "image/*";

    // Na mobilu preferujeme zadní fotoaparát
    picker.setAttribute("capture", "environment");

    picker.setAttribute(
      "aria-label",
      "Vybrat fotografii sériového èísla"
    );

    picker.hidden = true;

    document.body.appendChild(picker);


    // Kliknutí na ikonu fotoaparátu
    button.addEventListener("click", () => {

      if (button.disabled) {
        return;
      }

      picker.value = "";
      picker.click();

    });


    // Zpracování fotografie
    picker.addEventListener("change", async () => {

      const file = picker.files && picker.files[0];

      if (!file) {
        return;
      }

      if (!file.type.startsWith("image/")) {

        alert("Vyber prosím fotografii.");
        return;

      }

      const previousTitle = button.title;

      button.disabled = true;
      button.title = "Rozpoznávám sériové èíslo...";

      button.setAttribute("aria-busy", "true");

      try {

        // Naètení OCR
        const tesseract = await loadOCR();

        // Rozpoznání textu z fotografie
        const result = await tesseract.recognize(
          file,
          "eng"
        );

        const rawText = (
          (result && result.data && result.data.text) || ""
        ).trim();


        // Pokud nebyl rozpoznán žádný text
        if (!rawText) {

          alert(
            "Na fotografii se nepodaøilo rozpoznat text. " +
            "Zkus ostøejší snímek."
          );

          return;
        }


        // Úprava rozpoznaného textu
        const suggestion = rawText
          .split(/\r?\n/)
          .map(line => line.trim())
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ");


        // Kontrola uživatelem
        const confirmed = window.prompt(
          "Zkontroluj sériové èíslo a pøípadnì ho oprav:",
          suggestion
        );

        // Uživatel zrušil potvrzení
        if (confirmed === null) {
          return;
        }

        const serial = confirmed.trim();

        if (!serial) {
          return;
        }


        // Vyplnìní sériového èísla
        input.value = serial;

        input.dispatchEvent(
          new Event("input", { bubbles: true })
        );

        input.dispatchEvent(
          new Event("change", { bubbles: true })
        );

        input.focus();

      } catch (error) {

        console.error(
          "Chyba rozpoznávání sériového èísla:",
          error
        );

        alert(
          "Rozpoznávání se nepodaøilo. " +
          "Zkontroluj pøipojení k internetu " +
          "a zkus to znovu."
        );

      } finally {

        // Obnovení tlaèítka
        button.disabled = false;
        button.title = previousTitle;

        button.removeAttribute("aria-busy");

        picker.value = "";

      }

    });

  }


  // Spuštìní pro obì stránky
  function init() {

    // Detail existujícího majetku
    initScanner(
      "scan-serial",
      "edit-serial"
    );

    // Pøidání nového majetku
    initScanner(
      "add-serial-camera",
      "asset-serial"
    );

  }


  // Spuštìní po naètení stránky
  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      init,
      { once: true }
    );

  } else {

    init();

  }

})();