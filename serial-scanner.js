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
    let workerPromise = null;

    // Povolené znaky pro sériová čísla
    const SERIAL_CHARACTERS =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/._";

    // Načtení knihovny Tesseract.js
    function loadOCR() {

        if (
            window.Tesseract &&
            typeof window.Tesseract.createWorker === "function"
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
                    typeof window.Tesseract.createWorker === "function"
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


    // Vytvoření OCR workeru
    async function getWorker() {

        if (workerPromise) {
            return workerPromise;
        }

        workerPromise = (async () => {

            const tesseract = await loadOCR();

            const worker = await tesseract.createWorker(
                "eng",
                1
            );

            try {

                await worker.setParameters({
                    tessedit_char_whitelist: SERIAL_CHARACTERS,
                    preserve_interword_spaces: "1"
                });

                return worker;

            } catch (error) {

                await worker.terminate();
                throw error;

            }

        })().catch(error => {
            workerPromise = null;
            throw error;
        });

        return workerPromise;
    }


    // Vyčištění rozpoznaného textu
    function cleanSerial(text) {

        return text
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(Boolean)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();

    }


    // Zobrazení průběhu zpracování
    function createStatus() {

        const status = document.createElement("div");

        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");

        Object.assign(status.style, {
            position: "fixed",
            left: "50%",
            bottom: "24px",
            transform: "translateX(-50%)",
            background: "#263238",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: "12px",
            fontSize: "14px",
            fontFamily: "Arial, sans-serif",
            textAlign: "center",
            zIndex: "99999",
            boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
            maxWidth: "calc(100% - 32px)",
            boxSizing: "border-box"
        });

        status.textContent = "Připravuji rozpoznávání...";

        document.body.appendChild(status);

        return status;
    }


    // Inicializace tlačítka fotoaparátu
    function initScanner(buttonId, inputId) {

        const button = document.getElementById(buttonId);
        const input = document.getElementById(inputId);

        if (!button || !input) {
            return;
        }

        // Skryté pole pro fotografii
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


        // Kliknutí na fotoaparát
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
                picker.value = "";
                return;

            }

            const previousTitle = button.title;

            let status = null;

            button.disabled = true;
            button.title = "Rozpoznávám sériové číslo...";

            button.setAttribute("aria-busy", "true");

            try {

                status = createStatus();

                // Načtení nebo opětovné použití workeru
                const worker = await getWorker();

                status.textContent =
                    "Rozpoznávám sériové číslo...";

                // Rozpoznání textu
                const result = await worker.recognize(file);

                const rawText = (
                    (result && result.data && result.data.text) || ""
                ).trim();


                // Pokud nebyl nalezen text
                if (!rawText) {

                    status.remove();
                    status = null;

                    alert(
                        "Na fotografii se nepodařilo rozpoznat text. " +
                        "Zkus ostřejší snímek sériového čísla."
                    );

                    return;
                }


                // Vyčištění výsledku
                const suggestion = cleanSerial(rawText);

                // Odstranění stavové informace
                status.remove();
                status = null;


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

                if (status) {
                    status.remove();
                    status = null;
                }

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

                if (status) {
                    status.remove();
                }

                picker.value = "";

            }

        });

    }


    // Inicializace pro obě stránky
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