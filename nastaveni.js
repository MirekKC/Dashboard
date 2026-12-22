// ======================================================
// NAČTENÍ DAT
// ======================================================

const assets =
    JSON.parse(
        localStorage.getItem(
            "assets"
        )
    ) || [];

// ======================================================
// ODKAZY NA PRVKY
// ======================================================

const assetCount =
    document.getElementById(
        "asset-count"
    );

const documentCount =
    document.getElementById(
        "document-count"
    );

const photoCount =
    document.getElementById(
        "photo-count"
    );

const storageSize =
    document.getElementById(
        "storage-size"
    );

const exportButton =
    document.getElementById(
        "export-data"
    );

const importButton =
    document.getElementById(
        "import-data"
    );

const importFile =
    document.getElementById(
        "import-file"
    );
let pendingImportData =
    null;

const lastBackup =
    document.getElementById(
        "last-backup"
    );
const lastImport =
    document.getElementById(
        "last-import"
    );
    
const importModal =
    document.getElementById(
        "import-modal"
    );

const cancelImport =
    document.getElementById(
        "cancel-import"
    );

const confirmImport =
    document.getElementById(
        "confirm-import"
    );

// ======================================================
// STATISTIKY
// ======================================================

function aktualizujStatistiky(){

    let dokumenty = 0;

    let fotografie = 0;

    assets.forEach(asset => {

        dokumenty +=
            asset.documents
                ? asset.documents.length
                : 0;

        fotografie +=
            asset.photos
                ? asset.photos.length
                : 0;

    });

    assetCount.textContent =
        assets.length;

    documentCount.textContent =
        dokumenty;

    photoCount.textContent =
        fotografie;

    const size =
        JSON.stringify(
            assets
        ).length;

    if(size > 1024 * 1024){

        storageSize.textContent =
            (
                size /
                1024 /
                1024
            ).toFixed(2) +
            " MB";

    }
    else{

        storageSize.textContent =
            Math.round(
                size / 1024
            ) +
            " kB";

    }
}

// ======================================================
// POSLEDNÍ EXPORT A IMPORT
// ======================================================

function zobrazPosledniExport(){

    const datum =
        localStorage.getItem(
            "lastBackup"
        );

    if(!datum){

        return;
    }

    lastBackup.textContent =
        "Poslední export: " +
        new Date(datum)
            .toLocaleString(
                "cs-CZ"
            );
}

function zobrazPosledniImport(){

    const datum =
        localStorage.getItem(
            "lastImport"
        );

    if(!datum){
        return;
    }

    lastImport.textContent =
        "Poslední import: " +
        datum;
}

// ======================================================
// EXPORT
// ======================================================

if(exportButton){

    exportButton.addEventListener(
        "click",
        function(){

            const data =
                localStorage.getItem(
                    "assets"
                );

            const blob =
                new Blob(
                    [data],
                    {
                        type:
                        "application/json"
                    }
                );

            const url =
                URL.createObjectURL(
                    blob
                );

            const link =
                document.createElement(
                    "a"
                );

            link.href = url;

            const now =
    new Date();

const timestamp =

    now.getFullYear() +

    "-" +

    String(
        now.getMonth() + 1
    ).padStart(2, "0") +

    "-" +

    String(
        now.getDate()
    ).padStart(2, "0") +

    "-" +

    String(
        now.getHours()
    ).padStart(2, "0") +

    String(
        now.getMinutes()
    ).padStart(2, "0");

link.download =

    `domaci-hlidac-backup-${timestamp}.json`;

            link.click();

            URL.revokeObjectURL(
                url
            );

            localStorage.setItem(
                "lastBackup",
                new Date()
                    .toISOString()
            );

            zobrazPosledniExport();

        }
    );
}

// ======================================================
// OTEVŘENÍ IMPORTU
// ======================================================

if(importButton){

    importButton.addEventListener(
        "click",
        function(){

            importFile.click();

        }
    );
}

if(cancelImport){

    cancelImport.addEventListener(
        "click",
        function(){

            importModal.classList.add(
                "hidden"
            );

            pendingImportData =
                null;

        }
    );
}

if(confirmImport){

    confirmImport.addEventListener(
        "click",
        function(){

            if(!pendingImportData){
                return;
            }

            localStorage.setItem(
                "assets",
                JSON.stringify(
                    pendingImportData
                )
            );

            localStorage.setItem(
                "lastImport",
                new Date()
                    .toLocaleString(
                        "cs-CZ"
                    )
            );

            importModal.classList.add("hidden");

// Zpráva se zobrazí po obnovení stránky
    sessionStorage.setItem(
        "importSuccess",
        "Import byl úspěšně dokončen."
);

location.reload();

        }
    );
}

// ======================================================
// IMPORT
// ======================================================

if(importFile){

    importFile.addEventListener(
        "change",
        function(event){

            const file =
                event.target.files[0];

            if(!file){
                return;
            }

            const reader =
                new FileReader();

            reader.onload =
                function(e){

                    try{

                        pendingImportData =
                            JSON.parse(
                            e.target.result
                            );

                        importModal.classList.remove(
                            "hidden"
                            );           
                        }
                    catch{

                        alert(
                            "Neplatný soubor zálohy."
                        );

                    }

                };

            reader.readAsText(
                file
            );

        }
    );
}

// ======================================================
// AUTOMATICKÁ ZÁLOHA
// ======================================================
const autoBackup =
    JSON.parse(
        localStorage.getItem("autoBackup")
    );

const restoreAutoBackup =
    document.getElementById(
        "restore-auto-backup"
    );
    
const lastAutoBackup =
    document.getElementById(
        "last-auto-backup"
    );

if(lastAutoBackup){

    if(
        autoBackup &&
        autoBackup.createdAt
    ){

        lastAutoBackup.textContent =
            "Poslední automatická záloha: " +
            new Date(
                autoBackup.createdAt
            ).toLocaleString("cs-CZ");

    }else{

        lastAutoBackup.textContent =
            "Poslední automatická záloha: žádná";
    }
}

const autoBackupReason =
    document.getElementById(
        "auto-backup-reason"
    );

if(
    autoBackupReason &&
    autoBackup &&
    autoBackup.reason
){

    autoBackupReason.textContent =
        "Důvod: " + autoBackup.reason;

}else if(autoBackupReason){

    autoBackupReason.textContent =
        "Důvod: neuveden";

}
// ======================================================
// PRVNÍ VERZE FUNKCE OBNOVENÍ AUTOMATICKÉ ZÁLOHY
// ======================================================
const restoreBackupModal =
    document.getElementById(
        "restore-backup-modal"
    );

const restoreBackupReasonModal =
    document.getElementById(
        "restore-backup-reason"
    );

const cancelRestoreBackup =
    document.getElementById(
        "cancel-restore-backup"
    );

const confirmRestoreBackup =
    document.getElementById(
        "confirm-restore-backup"
    );

if(
    restoreAutoBackup &&
    autoBackup
){

    restoreAutoBackup.addEventListener(
        "click",
        function(){

    restoreBackupReasonModal.textContent =
        autoBackup.reason || "";

    restoreBackupModal.classList.remove(
        "hidden"
    );
}
    );
}

if(cancelRestoreBackup){

    cancelRestoreBackup.addEventListener(

        "click",

        function(){

            restoreBackupModal.classList.add(
                "hidden"
            );
        }
    );
}

if(confirmRestoreBackup){

    confirmRestoreBackup.addEventListener(

        "click",

        function(){

            localStorage.setItem(
                "assets",
                JSON.stringify(
                    autoBackup.assets || []
                )
            );

            localStorage.setItem(
                "deletedAssets",
                JSON.stringify(
                    autoBackup.deletedAssets || []
                )
            );
            location.reload();
        }
    );
}
// ======================================================
// PRVNÍ NAČTENÍ
// ======================================================

aktualizujStatistiky();

zobrazPosledniExport();

zobrazPosledniImport();

// ======================================================
// OZNÁMENÍ O ÚSPĚŠNÉM IMPORTU
// ======================================================

function zobrazImportToast(message){

    const toast = document.createElement("div");

    toast.className = "import-success-toast";

    toast.textContent = "✅ " + message;

    toast.setAttribute("role", "status");

    document.body.appendChild(toast);

    setTimeout(function(){

        toast.remove();

    }, 4000);
}

// Zobrazení zprávy po obnovení stránky
const importSuccess =
    sessionStorage.getItem("importSuccess");

if(importSuccess){

    sessionStorage.removeItem("importSuccess");

    zobrazImportToast(importSuccess);

}