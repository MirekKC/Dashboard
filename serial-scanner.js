/*
  DOMÁCÍ HLÍDAČ
  Rozpoznávání sériových čísel z fotografie

  Společný soubor pro:
  - Detail majetku
  - Přidání nového majetku
*/

(() => {
  "use strict";

  const OCR_URL =
    "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

  let ocrLoader = null;

  // Načtení knihovny pro rozpoznávání textu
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
            new Error("Knihovna OCR se nenačetla správně.")
          );
        }

      };

      script.onerror = () => {
        reject(
          new Error("Nepodařilo se načíst knihovnu OCR.")
        );
      };

      document.head.appendChild(script);

    }).catch(error => {
      ocrLoader = null;
      throw error;
    });

    return ocrLoader;
  }


  // Inicializace tlačítka fotoaparátu
  function initScanner(buttonId, inputId) {

    const button = document.getElementById(buttonId);
    const input = document.getElementById(inputId);

    if (!button || !input) {
      return;
    }

    // Skryté pole pro výběr fotografie
    const picker = document.createElement("input");

    picker.type = "file";
    picker.accept = "image/*";

    // Na mobilu preferujeme zadní fotoaparát
    picker.setAttribute("capture", "environment");

    picker.setAttribute(
      "aria-label",
      "Vybrat fotografii sériového čísla"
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
      button.title = "Rozpoznávám sériové číslo...";

      button.setAttribute("aria-busy", "true");

      try {

        // Načtení OCR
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
            "Na fotografii se nepodařilo rozpoznat text. " +
            "Zkus ostřejší snímek."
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
          "Zkontroluj sériové číslo a případně ho oprav:",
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


        // Vyplnění sériového čísla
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
          "Chyba rozpoznávání sériového čísla:",
          error
        );

        alert(
          "Rozpoznávání se nepodařilo. " +
          "Zkontroluj připojení k internetu " +
          "a zkus to znovu."
        );

      } finally {

        // Obnovení tlačítka
        button.disabled = false;
        button.title = previousTitle;

        button.removeAttribute("aria-busy");

        picker.value = "";

      }

    });

  }


  // Spuštění pro obě stránky
  function init() {

    // Detail existujícího majetku
    initScanner(
      "scan-serial",
      "edit-serial"
    );

    // Přidání nového majetku
    initScanner(
      "add-serial-camera",
      "asset-serial"
    );

  }


  // Spuštění po načtení stránky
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