/*
 DOMÁCÍ HLÍDAČ
 Rozpoznávání sériových čísel

 Společný soubor:
 - Detail majetku
 - Přidání nového majetku

 Funkce:
 - Živý náhled fotoaparátu
 - Zaměřovací rámeček
 - Zoom podle možností zařízení
 - Oříznutí fotografie
 - Úprava obrazu pro OCR
 - Ruční potvrzení výsledku
*/

(() => {
    "use strict";

    const OCR_URL =
        "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

    const SERIAL_CHARACTERS =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/._";

    let ocrLoader = null;
    let workerPromise = null;
    let scannerActive = false;

    // ==========================================
    // OCR KNIHOVNA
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
                    reject(new Error("OCR knihovna není dostupná."));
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
    // ÚPRAVA OBRAZU PRO OCR
    // ==========================================

    function prepareImage(source) {

        const canvas = document.createElement("canvas");

        const sourceWidth = source.width;
        const sourceHeight = source.height;

        if (!sourceWidth || !sourceHeight) {
            throw new Error("Neplatný rozměr fotografie.");
        }

        // Menší text zvětšíme pro lepší OCR.
        // Velké fotografie zbytečně nezvětšujeme.

        const scale = Math.min(
            3,
            Math.max(1, 1800 / sourceWidth)
        );

        canvas.width = Math.round(sourceWidth * scale);
        canvas.height = Math.round(sourceHeight * scale);

        const context = canvas.getContext("2d", {
            willReadFrequently: true
        });

        if (!context) {
            throw new Error("Nelze zpracovat fotografii.");
        }

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";

        context.drawImage(
            source,
            0,
            0,
            canvas.width,
            canvas.height
        );

        const imageData = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
        );

        const data = imageData.data;

        // Převod na odstíny šedi a zvýšení kontrastu.
        // Zachováváme i světlé písmo na tmavém štítku.

        for (let i = 0; i < data.length; i += 4) {

            const gray =
                data[i] * 0.299 +
                data[i + 1] * 0.587 +
                data[i + 2] * 0.114;

            const contrast = 1.45;

            const value = Math.max(
                0,
                Math.min(
                    255,
                    (gray - 128) * contrast + 128
                )
            );

            data[i] = value;
            data[i + 1] = value;
            data[i + 2] = value;
        }

        context.putImageData(imageData, 0, 0);

        return canvas;
    }

    // ==========================================
    // OCR A POTVRZENÍ
    // ==========================================

    async function recognizeSerial(image, input) {

        let status = null;

        try {

            status = createStatus();

            status.textContent =
                "Upravuji fotografii pro rozpoznávání...";

            const prepared = prepareImage(image);

            status.textContent =
                "Načítám rozpoznávání textu...";

            const worker = await getWorker();

            status.textContent =
                "Rozpoznávám sériové číslo...";

            // Režim pro jeden blok textu.
            // Umožňuje také dvouřádkové sériové číslo.

            await worker.setParameters({
                tessedit_pageseg_mode: "7"
            });

            const result = await worker.recognize(prepared);

            const rawText = (
                result &&
                result.data &&
                result.data.text
            ) || "";

            status.remove();
            status = null;

            const suggestion = cleanSerial(rawText);

            if (!suggestion) {

                alert(
                    "Nepodařilo se rozpoznat sériové číslo. " +
                    "Zkus lepší osvětlení nebo bližší záběr."
                );

                return;
            }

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

            input.value = serial;

            input.dispatchEvent(
                new Event("input", { bubbles: true })
            );

            input.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            input.focus();

        } finally {

            if (status) {
                status.remove();
            }

        }
    }

    // ==========================================
    // VLASTNÍ FOTOAPARÁT
    // ==========================================

    async function openCamera() {

        if (
            !navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia
        ) {
            throw new Error(
                "Prohlížeč nepodporuje přístup k fotoaparátu."
            );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                facingMode: {
                    ideal: "environment"
                },
                width: {
                    ideal: 1920
                },
                height: {
                    ideal: 1080
                }
            }
        });

        return new Promise((resolve, reject) => {

            let finished = false;

            const overlay = document.createElement("div");

            Object.assign(overlay.style, {
                position: "fixed",
                inset: "0",
                background: "#101418",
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

            title.textContent = "Zaměř sériové číslo";

            Object.assign(title.style, {
                fontSize: "18px",
                fontWeight: "600",
                textAlign: "center",
                marginBottom: "8px"
            });

            const description = document.createElement("div");

            description.textContent =
                "Umísti celé sériové číslo do zeleného rámečku.";

            Object.assign(description.style, {
                fontSize: "13px",
                color: "#cccccc",
                textAlign: "center",
                marginBottom: "16px"
            });

            // ==================================
            // ŽIVÝ OBRAZ
            // ==================================

            const viewport = document.createElement("div");

            Object.assign(viewport.style, {
                position: "relative",
                width: "100%",
                maxWidth: "650px",
                height: "min(58vh, 450px)",
                minHeight: "200px",
                background: "#000000",
                overflow: "hidden",
                borderRadius: "12px"
            });

            const video = document.createElement("video");

            video.autoplay = true;
            video.playsInline = true;
            video.muted = true;

            Object.assign(video.style, {
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block"
            });

            video.srcObject = stream;

            viewport.appendChild(video);

            // ==================================
            // ZAMĚŘOVACÍ RÁMEČEK
            // ==================================

            const frame = document.createElement("div");

            Object.assign(frame.style, {
                position: "absolute",
                left: "5%",
                top: "35%",
                width: "90%",
                height: "20%",
                border: "3px solid #4caf50",
                borderRadius: "8px",
                boxSizing: "border-box",
                boxShadow: "0 0 0 2000px rgba(0,0,0,0.35)",
                pointerEvents: "none"
            });

            viewport.appendChild(frame);

            // ==================================
            // PŘIBLÍŽENÍ FOTOAPARÁTU
            // ==================================

            const zoomWrapper = document.createElement("div");

            Object.assign(zoomWrapper.style, {
                width: "100%",
                maxWidth: "650px",
                marginTop: "18px",
                display: "none",
                alignItems: "center",
                gap: "12px"
            });

            const zoomLabel = document.createElement("span");

            zoomLabel.textContent = "Přiblížení";

            const zoom = document.createElement("input");

            zoom.type = "range";
            zoom.setAttribute(
                "aria-label",
                "Přiblížení fotoaparátu"
            );

            zoom.style.flex = "1";

            const zoomValue = document.createElement("span");

            zoomValue.textContent = "1×";

            zoomWrapper.append(
                zoomLabel,
                zoom,
                zoomValue
            );

            // ==================================
            // TLAČÍTKA
            // ==================================

            const buttons = document.createElement("div");

            Object.assign(buttons.style, {
                display: "flex",
                gap: "12px",
                width: "100%",
                maxWidth: "650px",
                marginTop: "22px"
            });

            const cancelButton = document.createElement("button");

            cancelButton.type = "button";
            cancelButton.textContent = "Zrušit";

            const captureButton = document.createElement("button");

            captureButton.type = "button";
            captureButton.textContent = "📷 Vyfotit";

            [cancelButton, captureButton].forEach(button => {

                Object.assign(button.style, {
                    flex: "1",
                    padding: "14px",
                    border: "none",
                    borderRadius: "10px",
                    fontSize: "15px",
                    fontWeight: "600",
                    cursor: "pointer"
                });

            });

            cancelButton.style.background = "#555555";
            cancelButton.style.color = "#ffffff";

            captureButton.style.background = "#4caf50";
            captureButton.style.color = "#ffffff";

            buttons.append(
                cancelButton,
                captureButton
            );

            overlay.append(
                title,
                description,
                viewport,
                zoomWrapper,
                buttons
            );

            document.body.appendChild(overlay);

            // ==================================
            // UKONČENÍ FOTOAPARÁTU
            // ==================================

            function finish(result, error = null) {

                if (finished) {
                    return;
                }

                finished = true;

                stream.getTracks().forEach(track => {
                    track.stop();
                });

                video.srcObject = null;

                overlay.remove();

                if (error) {
                    reject(error);
                } else {
                    resolve(result);
                }
            }

            cancelButton.addEventListener("click", () => {
                finish(null);
            });

            // ==================================
            // HARDWAROVÝ ZOOM
            // ==================================

            const track = stream.getVideoTracks()[0];

            if (
                track &&
                typeof track.getCapabilities === "function"
            ) {

                try {

                    const capabilities = track.getCapabilities();

                    if (capabilities.zoom) {

                        const min = capabilities.zoom.min;
                        const max = capabilities.zoom.max;
                        const step = capabilities.zoom.step || 0.1;

                        if (max > min) {

                            const settings = track.getSettings();

                            const initialZoom =
                                settings.zoom || min;

                            zoom.min = String(min);
                            zoom.max = String(max);
                            zoom.step = String(step);
                            zoom.value = String(initialZoom);

                            zoomValue.textContent =
                                Number(initialZoom).toFixed(1) + "×";

                            zoomWrapper.style.display = "flex";

                            zoom.addEventListener("input", async () => {

                                const value = Number(zoom.value);

                                zoomValue.textContent =
                                    value.toFixed(1) + "×";

                                try {

                                    await track.applyConstraints({
                                        advanced: [{
                                            zoom: value
                                        }]
                                    });

                                } catch (error) {

                                    console.warn(
                                        "Zoom není dostupný:",
                                        error
                                    );

                                }

                            });

                        }

                    }

                } catch (error) {

                    console.warn(
                        "Nelze zjistit možnosti zoomu:",
                        error
                    );

                }

            }

            // ==================================
            // VYFOTOGRAFOVÁNÍ VÝŘEZU
            // ==================================

            captureButton.addEventListener("click", () => {

                if (
                    !video.videoWidth ||
                    !video.videoHeight
                ) {
                    alert("Fotoaparát ještě není připraven.");
                    return;
                }

                try {

                    const videoRect =
                        video.getBoundingClientRect();

                    const frameRect =
                        frame.getBoundingClientRect();

                    const sourceWidth = video.videoWidth;
                    const sourceHeight = video.videoHeight;

                    // Video používá object-fit: contain.
                    // Spočítáme skutečnou zobrazenou oblast.

                    const displayScale = Math.min(
                        videoRect.width / sourceWidth,
                        videoRect.height / sourceHeight
                    );

                    const displayedWidth =
                        sourceWidth * displayScale;

                    const displayedHeight =
                        sourceHeight * displayScale;

                    const displayX =
                        videoRect.left +
                        (videoRect.width - displayedWidth) / 2;

                    const displayY =
                        videoRect.top +
                        (videoRect.height - displayedHeight) / 2;

                    // Převod souřadnic rámečku na snímek.

                    const left = Math.max(
                        frameRect.left,
                        displayX
                    );

                    const top = Math.max(
                        frameRect.top,
                        displayY
                    );

                    const right = Math.min(
                        frameRect.right,
                        displayX + displayedWidth
                    );

                    const bottom = Math.min(
                        frameRect.bottom,
                        displayY + displayedHeight
                    );

                    if (right <= left || bottom <= top) {

                        alert(
                            "Rámeček není uvnitř obrazu fotoaparátu."
                        );

                        return;
                    }

                    const sx =
                        (left - displayX) / displayScale;

                    const sy =
                        (top - displayY) / displayScale;

                    const sw =
                        (right - left) / displayScale;

                    const sh =
                        (bottom - top) / displayScale;

                    const canvas =
                        document.createElement("canvas");

                    canvas.width = Math.max(
                        1,
                        Math.round(sw)
                    );

                    canvas.height = Math.max(
                        1,
                        Math.round(sh)
                    );

                    const context = canvas.getContext("2d");

                    if (!context) {
                        throw new Error(
                            "Nelze vytvořit výřez fotografie."
                        );
                    }

                    context.drawImage(
                        video,
                        sx,
                        sy,
                        sw,
                        sh,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    finish(canvas);

                } catch (error) {

                    finish(null, error);

                }

            });

            // ==================================
            // SPUŠTĚNÍ NÁHLEDU
            // ==================================

            video.play().catch(error => {
                finish(null, error);
            });

        });
    }

    // ==========================================
    // ZÁLOŽNÍ VÝBĚR FOTOGRAFIE
    // ==========================================

    function selectPhoto() {

        return new Promise(resolve => {

            const picker = document.createElement("input");

            picker.type = "file";
            picker.accept = "image/*";

            picker.style.display = "none";

            document.body.appendChild(picker);

            let finished = false;

            function finish(result) {

                if (finished) {
                    return;
                }

                finished = true;

                window.removeEventListener(
                    "focus",
                    checkCancellation
                );

                picker.remove();

                resolve(result);
            }

            function checkCancellation() {

                setTimeout(() => {

                    if (
                        !finished &&
                        (!picker.files || !picker.files.length)
                    ) {
                        finish(null);
                    }

                }, 1000);
            }

            picker.addEventListener("change", () => {

                const file =
                    picker.files && picker.files[0];

                finish(file || null);

            });

            picker.addEventListener("cancel", () => {
                finish(null);
            });

            window.addEventListener(
                "focus",
                checkCancellation
            );

            picker.click();

        });
    }

    function loadPhoto(file) {

        return new Promise((resolve, reject) => {

            const url = URL.createObjectURL(file);

            const image = new Image();

            image.onload = () => {

                URL.revokeObjectURL(url);

                const canvas =
                    document.createElement("canvas");

                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;

                const context = canvas.getContext("2d");

                if (!context) {
                    reject(new Error("Nelze otevřít fotografii."));
                    return;
                }

                context.drawImage(image, 0, 0);

                resolve(canvas);
            };

            image.onerror = () => {

                URL.revokeObjectURL(url);

                reject(new Error("Fotografii nelze načíst."));
            };

            image.src = url;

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

        button.addEventListener("click", async () => {

            if (button.disabled || scannerActive) {
                return;
            }

            scannerActive = true;

            const previousTitle = button.title;

            button.disabled = true;

            button.title = "Skener sériového čísla";

            button.setAttribute("aria-busy", "true");

            try {

                let image = null;

                try {

                    image = await openCamera();

                } catch (cameraError) {

                    console.warn(
                        "Fotoaparát není dostupný:",
                        cameraError
                    );

                    const usePhoto = window.confirm(
                        "Nepodařilo se otevřít fotoaparát. " +
                        "Chceš vybrat fotografii ze zařízení?"
                    );

                    if (!usePhoto) {
                        return;
                    }

                    const file = await selectPhoto();

                    if (!file) {
                        return;
                    }

                    if (!file.type.startsWith("image/")) {

                        alert("Vyber prosím obrázek.");

                        return;
                    }

                    image = await loadPhoto(file);

                }

                if (!image) {
                    return;
                }

                await recognizeSerial(image, input);

            } catch (error) {

                console.error(
                    "Chyba skeneru sériového čísla:",
                    error
                );

                alert(
                    "Rozpoznávání se nepodařilo. " +
                    "Zkontroluj oprávnění fotoaparátu " +
                    "a zkus to znovu."
                );

            } finally {

                button.disabled = false;

                button.title = previousTitle;

                button.removeAttribute("aria-busy");

                scannerActive = false;

            }

        });

    }

    // ==========================================
    // SPUŠTĚNÍ NA OBOU STRÁNKÁCH
    // ==========================================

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