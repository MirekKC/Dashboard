/*
 DOMÁCÍ HLÍDAČ
 Rozpoznávání sériových čísel z fotografie

 Společný soubor pro:
 - Detail majetku
 - Přidání nového majetku

 Funkce:
 - Fotografování nebo výběr snímku
 - Náhled s výběrovým rámečkem
 - Posouvání a přibližování fotografie
 - OCR pouze z vybrané oblasti
 - Ruční kontrola před vložením
*/

(() => {
    "use strict";

    const OCR_URL =
        "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

    const SERIAL_CHARACTERS =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/._";

    let ocrLoader = null;
    let workerPromise = null;

    // ==========================================
    // OCR
    // ==========================================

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
                    reject(new Error("Knihovna OCR se nenačetla."));
                }
            };

            script.onerror = () => {
                reject(new Error("Nepodařilo se načíst OCR."));
            };

            document.head.appendChild(script);
        }).catch(error => {
            ocrLoader = null;
            throw error;
        });

        return ocrLoader;
    }

    async function getWorker() {
        if (workerPromise) {
            return workerPromise;
        }

        workerPromise = (async () => {
            const tesseract = await loadOCR();

            const worker = await tesseract.createWorker("eng", 1);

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

    function cleanSerial(text) {
        return text
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(Boolean)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
    }

    // ==========================================
    // STAVOVÁ INFORMACE
    // ==========================================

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
            zIndex: "100001",
            boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
            maxWidth: "calc(100% - 32px)",
            boxSizing: "border-box"
        });

        status.textContent = "Připravuji rozpoznávání...";

        document.body.appendChild(status);

        return status;
    }

    // ==========================================
    // NAČTENÍ FOTOGRAFIE
    // ==========================================

    function loadImage(file) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const image = new Image();

            image.onload = () => {
                URL.revokeObjectURL(url);
                resolve(image);
            };

            image.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error("Fotografii nelze otevřít."));
            };

            image.src = url;
        });
    }

    // ==========================================
    // VÝBĚR OBLASTI FOTOGRAFIE
    // ==========================================

    function selectImageArea(image) {
        return new Promise(resolve => {

            const overlay = document.createElement("div");

            Object.assign(overlay.style, {
                position: "fixed",
                inset: "0",
                background: "rgba(0,0,0,0.88)",
                zIndex: "100000",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
                boxSizing: "border-box",
                fontFamily: "Arial, sans-serif",
                color: "#ffffff"
            });

            const title = document.createElement("div");

            title.textContent = "Zaměř sériové číslo do rámečku";

            Object.assign(title.style, {
                fontSize: "17px",
                fontWeight: "600",
                textAlign: "center",
                marginBottom: "8px"
            });

            const description = document.createElement("div");

            description.textContent =
                "Posuň fotografii prstem a případně ji přibliž.";

            Object.assign(description.style, {
                fontSize: "13px",
                color: "#cccccc",
                textAlign: "center",
                marginBottom: "16px"
            });

            const viewport = document.createElement("div");

            Object.assign(viewport.style, {
                position: "relative",
                width: "100%",
                maxWidth: "600px",
                height: "min(55vh, 430px)",
                minHeight: "220px",
                overflow: "hidden",
                background: "#111111",
                borderRadius: "12px",
                touchAction: "none",
                cursor: "grab",
                userSelect: "none"
            });

            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            Object.assign(canvas.style, {
                width: "100%",
                height: "100%",
                display: "block"
            });

            viewport.appendChild(canvas);

            // Viditelný výběrový rámeček
            const frame = document.createElement("div");

            Object.assign(frame.style, {
                position: "absolute",
                left: "5%",
                top: "35%",
                width: "90%",
                height: "30%",
                border: "3px solid #4caf50",
                borderRadius: "8px",
                boxSizing: "border-box",
                boxShadow: "0 0 0 2000px rgba(0,0,0,0.35)",
                pointerEvents: "none"
            });

            viewport.appendChild(frame);

            // Posuvník přiblížení
            const zoomWrapper = document.createElement("div");

            Object.assign(zoomWrapper.style, {
                width: "100%",
                maxWidth: "600px",
                marginTop: "18px",
                display: "flex",
                alignItems: "center",
                gap: "12px"
            });

            const zoomLabel = document.createElement("span");
            zoomLabel.textContent = "Přiblížení";

            const zoom = document.createElement("input");

            zoom.type = "range";
            zoom.min = "1";
            zoom.max = "4";
            zoom.step = "0.05";
            zoom.value = "1";
            zoom.setAttribute("aria-label", "Přiblížení fotografie");

            zoom.style.flex = "1";

            zoomWrapper.append(zoomLabel, zoom);

            // Tlačítka
            const buttons = document.createElement("div");

            Object.assign(buttons.style, {
                display: "flex",
                gap: "12px",
                marginTop: "22px",
                width: "100%",
                maxWidth: "600px"
            });

            const cancelButton = document.createElement("button");

            cancelButton.type = "button";
            cancelButton.textContent = "Zrušit";

            const confirmButton = document.createElement("button");

            confirmButton.type = "button";
            confirmButton.textContent = "Rozpoznat";

            [cancelButton, confirmButton].forEach(button => {
                Object.assign(button.style, {
                    flex: "1",
                    padding: "13px",
                    border: "none",
                    borderRadius: "10px",
                    fontSize: "15px",
                    fontWeight: "600",
                    cursor: "pointer"
                });
            });

            cancelButton.style.background = "#555555";
            cancelButton.style.color = "#ffffff";

            confirmButton.style.background = "#4caf50";
            confirmButton.style.color = "#ffffff";

            buttons.append(cancelButton, confirmButton);

            overlay.append(
                title,
                description,
                viewport,
                zoomWrapper,
                buttons
            );

            document.body.appendChild(overlay);

            // ==================================
            // VYKRESLOVÁNÍ FOTOGRAFIE
            // ==================================

            let scale = 1;
            let offsetX = 0;
            let offsetY = 0;

            let dragging = false;
            let lastX = 0;
            let lastY = 0;

            let baseScale = 1;

            function resizeCanvas() {
                const rect = viewport.getBoundingClientRect();

                canvas.width = Math.max(1, Math.round(rect.width));
                canvas.height = Math.max(1, Math.round(rect.height));

                baseScale = Math.min(
                    canvas.width / image.naturalWidth,
                    canvas.height / image.naturalHeight
                );

                draw();
            }

            function draw() {
                const width = image.naturalWidth * baseScale * scale;
                const height = image.naturalHeight * baseScale * scale;

                const x = (canvas.width - width) / 2 + offsetX;
                const y = (canvas.height - height) / 2 + offsetY;

                context.clearRect(
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                context.drawImage(
                    image,
                    x,
                    y,
                    width,
                    height
                );
            }

            resizeCanvas();

            // ==================================
            // POSOUVÁNÍ FOTOGRAFIE
            // ==================================

            viewport.addEventListener("pointerdown", event => {
                dragging = true;

                lastX = event.clientX;
                lastY = event.clientY;

                viewport.setPointerCapture(event.pointerId);
            });

            viewport.addEventListener("pointermove", event => {
                if (!dragging) {
                    return;
                }

                offsetX += event.clientX - lastX;
                offsetY += event.clientY - lastY;

                lastX = event.clientX;
                lastY = event.clientY;

                draw();
            });

            function stopDragging() {
                dragging = false;
            }

            viewport.addEventListener("pointerup", stopDragging);
            viewport.addEventListener("pointercancel", stopDragging);

            zoom.addEventListener("input", () => {
                scale = Number(zoom.value);
                draw();
            });

            // ==================================
            // OŘÍZNUTÍ VYBRANÉ OBLASTI
            // ==================================

            function cropSelection() {
                const frameRect = frame.getBoundingClientRect();
                const canvasRect = canvas.getBoundingClientRect();

                const frameX = frameRect.left - canvasRect.left;
                const frameY = frameRect.top - canvasRect.top;

                const frameWidth = frameRect.width;
                const frameHeight = frameRect.height;

                const displayedWidth =
                    image.naturalWidth * baseScale * scale;

                const displayedHeight =
                    image.naturalHeight * baseScale * scale;

                const imageX =
                    (canvas.width - displayedWidth) / 2 + offsetX;

                const imageY =
                    (canvas.height - displayedHeight) / 2 + offsetY;

                const factor = baseScale * scale;

                let sx = (frameX - imageX) / factor;
                let sy = (frameY - imageY) / factor;

                let sw = frameWidth / factor;
                let sh = frameHeight / factor;

                // Omezení na hranice fotografie
                const right = Math.min(
                    image.naturalWidth,
                    sx + sw
                );

                const bottom = Math.min(
                    image.naturalHeight,
                    sy + sh
                );

                sx = Math.max(0, sx);
                sy = Math.max(0, sy);

                sw = right - sx;
                sh = bottom - sy;

                if (sw <= 0 || sh <= 0) {
                    return null;
                }

                const cropped = document.createElement("canvas");

                cropped.width = Math.max(1, Math.round(sw));
                cropped.height = Math.max(1, Math.round(sh));

                const croppedContext = cropped.getContext("2d");

                croppedContext.drawImage(
                    image,
                    sx,
                    sy,
                    sw,
                    sh,
                    0,
                    0,
                    cropped.width,
                    cropped.height
                );

                return cropped;
            }

            // ==================================
            // UKONČENÍ VÝBĚRU
            // ==================================

            let finished = false;

            function finish(result) {
                if (finished) {
                    return;
                }

                finished = true;

                window.removeEventListener("resize", resizeCanvas);

                overlay.remove();

                resolve(result);
            }

            cancelButton.addEventListener("click", () => {
                finish(null);
            });

            confirmButton.addEventListener("click", () => {
                const cropped = cropSelection();

                if (!cropped) {
                    alert(
                        "Rámeček musí obsahovat část fotografie."
                    );
                    return;
                }

                finish(cropped);
            });

            window.addEventListener("resize", resizeCanvas);
        });
    }

    // ==========================================
    // INICIALIZACE SKENERU
    // ==========================================

    function initScanner(buttonId, inputId) {
        const button = document.getElementById(buttonId);
        const input = document.getElementById(inputId);

        if (!button || !input) {
            return;
        }

        const picker = document.createElement("input");

        picker.type = "file";
        picker.accept = "image/*";
        picker.setAttribute("capture", "environment");

        picker.setAttribute(
            "aria-label",
            "Vybrat fotografii sériového čísla"
        );

        picker.hidden = true;

        document.body.appendChild(picker);

        button.addEventListener("click", () => {
            if (button.disabled) {
                return;
            }

            picker.value = "";
            picker.click();
        });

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
                // Načtení fotografie
                const image = await loadImage(file);

                // Výběr oblasti
                const cropped = await selectImageArea(image);

                if (!cropped) {
                    return;
                }

                status = createStatus();

                // Načtení OCR
                const worker = await getWorker();

                status.textContent =
                    "Rozpoznávám sériové číslo...";

                // OCR pouze z výřezu
                const result = await worker.recognize(cropped);

                const rawText = (
                    (result && result.data && result.data.text) || ""
                ).trim();

                status.remove();
                status = null;

                if (!rawText) {
                    alert(
                        "Ve vybrané oblasti nebyl rozpoznán text. " +
                        "Zkus přesnější výběr."
                    );
                    return;
                }

                const suggestion = cleanSerial(rawText);

                // Ruční kontrola
                const confirmed = window.prompt(
                    "Zkontroluj sériové číslo a případně ho oprav:",
                    suggestion
                );

                if (confirmed === null) {
                    return;
                }

                const serial = confirmed.trim();

                if (!serial) {
                    return;
                }

                // Vložení výsledku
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
                    "Zkus to prosím znovu."
                );

            } finally {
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

    // ==========================================
    // SPUŠTĚNÍ
    // ==========================================

    function init() {
        initScanner(
            "scan-serial",
            "edit-serial"
        );

        initScanner(
            "add-serial-camera",
            "asset-serial"
        );
    }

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