// ======================================================
// ZÍSKÁNÍ ID Z URL
// ======================================================

const params =
    new URLSearchParams(
        window.location.search
    );

const id =
    Number(
        params.get("id")
    );

// ======================================================
// NAČTENÍ MAJETKU
// ======================================================

const assets =
    JSON.parse(localStorage.getItem("assets")) || [];

const deletedAssets =
    JSON.parse(localStorage.getItem("deletedAssets")) || [];

// ======================================================
// HLEDÁNÍ POLOŽKY
// ======================================================

const item =
    assets.find(
        asset => asset.id === id
    );

if(item){

    if(!item.documents){
        item.documents = [];
    }

    if(!item.photos){
        item.photos = [];
    }

// ======================================================
// Historie oprav a servisu
// ======================================================

    if(!Array.isArray(item.serviceHistory)){
        item.serviceHistory = [];
    }

}

// ======================================================
// ODKAZY NA PRVKY
// ======================================================

const detailView =
    document.getElementById(
        "detail-view"
    );

const editView =
    document.getElementById(
        "edit-view"
    );

const editButton =
    document.getElementById(
        "edit-asset"
    );

const cancelButton =
    document.getElementById(
        "cancel-edit"
    );

const saveButton =
    document.getElementById(
        "save-edit"
    );

const saveMessage =
    document.getElementById(
        "save-message"
    );
    
const addDocumentButton =
    document.getElementById(
        "add-document"
    );

const documentUpload =
    document.getElementById(
        "document-upload"
    );
    
    console.log(documentUpload);

const documentsList =
    document.getElementById(
        "documents-list"
    );

// ======================================================
// AKTUALIZACE DETAILU
// ======================================================

function aktualizujDetail(){

    if(!item){
        return;
    }

    document.getElementById(
        "detail-name"
    ).textContent =
        item.name;

    document.getElementById(
        "detail-category"
    ).textContent =
        item.category;

    document.getElementById(
        "detail-price"
    ).textContent =
        Number(item.price)
            .toLocaleString("cs-CZ")
        + " "
        + item.currency;

    document.getElementById(
        "detail-date"
    ).textContent =
        item.purchaseDate;

    document.getElementById(
        "detail-warranty"
    ).textContent =
        item.warrantyMonths
        + " měsíců";

    document.getElementById(
        "detail-seller"
    ).textContent =
        item.seller || "-";

    document.getElementById(
        "detail-serial"
    ).textContent =
        item.serialNumber || "-";

    document.getElementById(
        "detail-note"
    ).textContent =
        item.note || "-";

}

// ======================================================
// PRVNÍ VYKRESLENÍ
// ======================================================

if(item){

    aktualizujDetail();
    vykresliDokumenty();

}

function otevriDokument(id){

    const dokument =
        item.documents.find(
            doc => doc.id === id
        );

    if(!dokument){
        return;
    }

    const noveOkno =
        window.open();

    noveOkno.document.write(`

        <iframe
            src="${dokument.data}"
            width="100%"
            height="100%"
            style="
                border:none;
                position:fixed;
                top:0;
                left:0;
            ">
        </iframe>

    `);
}

function smazDokument(id){

    item.documents =
        item.documents.filter(
            doc => doc.id !== id
        );

    localStorage.setItem(
        "assets",
        JSON.stringify(
            assets
        )
    );

    vykresliDokumenty();
}

function otevriFotku(id){

    const foto =
        item.photos.find(
            photo => photo.id === id
        );

    if(!foto){
        return;
    }

    document.getElementById(
        "photo-preview"
    ).src = foto.data;

    document.getElementById(
        "photo-modal"
    ).classList.remove(
        "hidden"
    );
}

function smazFotku(id){

    item.photos =
        item.photos.filter(
            photo => photo.id !== id
        );

    console.log(
        "Photo size:",
        Math.round(
            compressed.length / 1024
        ),
        "kB"
    );

    localStorage.setItem(
        "assets",
        JSON.stringify(
            assets
        )
    );

    vykresliDokumenty();
}


const photoModal =
    document.getElementById(
        "photo-modal"
    );

if(photoModal){

    photoModal.addEventListener(
        "click",
        function(){

            photoModal.classList.add(
                "hidden"
            );

        }
    );
}

// ======================================================
// PŘEPNUTÍ DO EDITACE
// ======================================================

if(editButton){

    editButton.addEventListener(
        "click",
        function(){

            detailView.classList.add(
                "hidden"
            );

            editView.classList.remove(
                "hidden"
            );

            document.getElementById(
                "edit-name"
            ).value =
                item.name || "";

            document.getElementById(
                "edit-category"
            ).value =
                item.category || "";

            document.getElementById(
                "edit-price"
            ).value =
                item.price || "";

            document.getElementById(
                "edit-currency"
            ).value =
                item.currency || "Kč";

            document.getElementById(
                "edit-date"
            ).value =
                item.purchaseDate || "";

            document.getElementById(
                "edit-warranty"
            ).value =
                item.warrantyMonths || "";

            document.getElementById(
                "edit-seller"
            ).value =
                item.seller || "";

            document.getElementById(
                "edit-serial"
            ).value =
                item.serialNumber || "";

            document.getElementById(
                "edit-note"
            ).value =
                item.note || "";

        }
    );

}

// ======================================================
// ZRUŠENÍ EDITACE
// ======================================================

if(cancelButton){

    cancelButton.addEventListener(
        "click",
        function(){

            editView.classList.add(
                "hidden"
            );

            detailView.classList.remove(
                "hidden"
            );

        }
    );

}

// ======================================================
// ULOŽENÍ ZMĚN
// ======================================================

if(saveButton){

    saveButton.addEventListener(
        "click",
        function(){

            item.name =
                document.getElementById(
                    "edit-name"
                ).value;

            item.category =
                document.getElementById(
                    "edit-category"
                ).value;

            item.price =
                Number(
                    document.getElementById(
                        "edit-price"
                    ).value
                );

            item.currency =
                document.getElementById(
                    "edit-currency"
                ).value;

            item.purchaseDate =
                document.getElementById(
                    "edit-date"
                ).value;

            item.warrantyMonths =
                Number(
                    document.getElementById(
                        "edit-warranty"
                    ).value
                );

            item.seller =
                document.getElementById(
                    "edit-seller"
                ).value;

            item.serialNumber =
                document.getElementById(
                    "edit-serial"
                ).value;

            item.note =
                document.getElementById(
                    "edit-note"
                ).value;

            localStorage.setItem(
                "assets",
                JSON.stringify(
                    assets
                )
            );
            
            vykresliDokumenty();
            aktualizujDetail();

            editView.classList.add(
                "hidden"
            );

            detailView.classList.remove(
                "hidden"
            );

            if(saveMessage){

                saveMessage.classList.remove(
                    "hidden"
                );

                setTimeout(
                    function(){

                        saveMessage.classList.add(
                            "hidden"
                        );

                    },
                    3000
                );

            }

        }
    );

}

// ======================================================
// SMAZÁNÍ POLOŽKY
// ======================================================

const deleteButton =
    document.getElementById(
        "delete-asset"
    );

const deleteModal =
    document.getElementById(
        "delete-modal"
    );

const deleteItemName =
    document.getElementById(
        "delete-item-name"
    );

const cancelDelete =
    document.getElementById(
        "cancel-delete"
    );

const confirmDelete =
    document.getElementById(
        "confirm-delete"
    );

if(deleteButton){

    deleteButton.addEventListener(
        "click",
        function(){

            deleteItemName.textContent =
                item.name;

            deleteModal.classList.remove(
                "hidden"
            );

        }
    );

}

if(cancelDelete){

    cancelDelete.addEventListener(
        "click",
        function(){

            deleteModal.classList.add(
                "hidden"
            );

        }
    );

}

if(confirmDelete){

    confirmDelete.addEventListener("click",function(){

        createAutoBackup(
            `Před smazáním položky ${item.name}`
        );

        deletedAssets.push({
            ...item,
            deletedAt: new Date().toISOString()
        });


localStorage.setItem(
    "deletedAssets",
    JSON.stringify(deletedAssets)
);

 const novySeznam =

    assets.filter(asset => asset.id !== item.id);

    localStorage.setItem(
        "assets",
    JSON.stringify(novySeznam)
    );

        window.location.href ="majetek.html";
 });
}

function showSaveToast() {
    const toast = document.getElementById("save-toast");

    toast.classList.remove("hidden");

    setTimeout(() => {
        toast.classList.add("hidden");
    }, 3000);
}

if(addDocumentButton){

    addDocumentButton.addEventListener(
        "click",
        function(){

            documentUpload.click();

        }
    );
}

// ======================================================
// Komprese obrázků
// ======================================================


async function zmensiObrazek(file){

    return new Promise((resolve) => {

        const reader =
            new FileReader();

        const img =
            new Image();

        reader.onload = async function(e){

            img.src =
                e.target.result;
        };

        img.onload = function(){

            const canvas =
                document.createElement(
                    "canvas"
                );

            let width =
                img.width;

            let height =
                img.height;

            const maxSize = 1600;

            if(width > height){

                if(width > maxSize){

                    height =
                        height *
                        (maxSize / width);

                    width =
                        maxSize;
                }
            }
            else{

                if(height > maxSize){

                    width =
                        width *
                        (maxSize / height);

                    height =
                        maxSize;
                }
            }

            canvas.width =
                width;

            canvas.height =
                height;

            const ctx =
                canvas.getContext(
                    "2d"
                );

            ctx.drawImage(
                img,
                0,
                0,
                width,
                height
            );

            resolve(
                canvas.toDataURL(
                    "image/jpeg",
                    0.8
                )
            );
        };

        reader.readAsDataURL(
            file
        );
    });
}

if(documentUpload){

    documentUpload.addEventListener(
        "change",
        function(event){

            const file =
                event.target.files[0];

            if(!file){
                return;
            }

console.log(file);

            const reader =
                new FileReader();

            reader.onload =
                function(e){

            const fileData = {

                    id: Date.now(),

                    name: file.name,

                    type: file.type,

                    data: e.target.result

                };

if(file.type.startsWith("image/")){

    zmensiObrazek(file)
    .then(compressed => {
    
console.log(
    "KOMPRESOVANO",
    compressed.length
);

        item.photos.push({

            id: Date.now(),

            name: file.name,

            type: file.type,

            data: compressed

        });

        localStorage.setItem(
            "assets",
            JSON.stringify(
                assets
            )
        );

        vykresliDokumenty();

    });

}

else{

    item.documents.push(fileData);

}

                    localStorage.setItem(
                        "assets",
                        JSON.stringify(
                            assets
                        )
                    );

                    console.log(
                        item.documents
                    );
                };

            reader.readAsDataURL(
                file
            );
        }
    );
}

function vykresliDokumenty(){

    console.log(
        "VYKRESLUJI",
        item.documents.length,
        item.photos.length
        );

    const documentsColumn =
        document.getElementById(
            "documents-column"
        );

    const photosColumn =
        document.getElementById(
            "photos-column"
        );

    documentsColumn.innerHTML = "";
    photosColumn.innerHTML = "";

    item.documents.forEach(doc => {

        documentsColumn.innerHTML += `

    <div class="document-item">

        <span
            onclick="otevriDokument(${doc.id})">

            📄 ${doc.name}

        </span>

        <span
            class="delete-document"
            onclick="smazDokument(${doc.id})">

            🗑

        </span>

    </div>

`;

    });

item.photos.forEach(photo => {

    photosColumn.innerHTML += `

    <div class="photo-wrapper">

        <div
            class="photo-thumb"
            onclick="otevriFotku(${photo.id})">

            <img
                src="${photo.data}"
                alt="${photo.name}">

        </div>

        <span
            class="delete-photo"
            onclick="smazFotku(${photo.id})">

            🗑

        </span>

    </div>
`;

});

    if(
        item.documents.length === 0 &&
        item.photos.length === 0
    ){

        documentsColumn.innerHTML =
            `<p class="documents-empty">
                Žádné přílohy.
            </p>`;
    }
}
// ======================================================
// Automatické zálohy
// ======================================================
function createAutoBackup(reason){

    const backup = {

        createdAt: new Date().toISOString(),

        reason: reason,

        assets: JSON.parse(
            localStorage.getItem("assets")
        ) || [],

        deletedAssets: JSON.parse(
            localStorage.getItem("deletedAssets")
        ) || []

    };

    localStorage.setItem(
        "autoBackup",
        JSON.stringify(backup)
    );

}

// ======================================================
// HISTORIE OPRAV A SERVISU
// ======================================================

// ID právě upravovaného servisního záznamu.
// null znamená přidání nového záznamu.

let editingServiceId = null;

const addServiceButton =
    document.getElementById("add-service");

const serviceModal =
    document.getElementById("service-modal");

const cancelServiceButton =
    document.getElementById("cancel-service");

const saveServiceButton =
    document.getElementById("save-service");

const serviceList =
    document.getElementById("service-list");

const serviceTotal =
    document.getElementById("service-total");

// ======================================================
// OTEVŘENÍ FORMULÁŘE
// ======================================================

if(addServiceButton && serviceModal){

    addServiceButton.addEventListener("click", function(){
        editingServiceId = null;

        document.querySelector(
            "#service-modal h2"
        ).textContent = "Přidat servisní záznam";

        saveServiceButton.textContent = "Uložit záznam";

        // Vyčištění formuláře
        document.getElementById("service-date").value =
            new Date().toLocaleDateString("en-CA");

        document.getElementById("service-type").value = "Oprava";
        document.getElementById("service-description").value = "";
        document.getElementById("service-price").value = "";
        document.getElementById("service-company").value = "";
        document.getElementById("service-note").value = "";

        serviceModal.classList.remove("hidden");

    });

}

// ======================================================
// ZAVŘENÍ FORMULÁŘE
// ======================================================

if(cancelServiceButton){

    cancelServiceButton.addEventListener("click", function(){

        serviceModal.classList.add("hidden");

    });

}

// ======================================================
// ULOŽENÍ SERVISNÍHO ZÁZNAMU
// ======================================================

if(saveServiceButton && item){

    saveServiceButton.addEventListener("click", function(){

        const date =
            document.getElementById("service-date").value;

        const type =
            document.getElementById("service-type").value;

        const description =
            document.getElementById("service-description").value.trim();

        const priceInput =
            document.getElementById("service-price").value;

        const company =
            document.getElementById("service-company").value.trim();

        const note =
            document.getElementById("service-note").value.trim();

        // Kontrola povinných polí
        if(!date || !description){

            alert("Vyplň datum a popis opravy.");
            return;

        }

        const price =
            priceInput === "" ? 0 : Number(priceInput);

        if(!Number.isFinite(price) || price < 0){

            alert("Zadej platnou cenu opravy.");
            return;

        }

// ======================================================
// ROZLIŠENÍ PŘIDÁNÍ A ÚPRAVY ZÁZNAMU
// ======================================================

// Připravíme aktualizovaný seznam bez změny původních dat
const updatedHistory = [...item.serviceHistory];

if(editingServiceId !== null){

    // ÚPRAVA EXISTUJÍCÍHO ZÁZNAMU

    const recordIndex = updatedHistory.findIndex(
        record => record.id === editingServiceId
    );

    if(recordIndex === -1){

        alert("Upravovaný servisní záznam nebyl nalezen.");
        return;

    }

    updatedHistory[recordIndex] = {
        ...updatedHistory[recordIndex],
        date,
        type,
        description,
        price,
        company,
        note
    };

}else{

    // PŘIDÁNÍ NOVÉHO ZÁZNAMU

    updatedHistory.push({

        id: Date.now(),

        date,
        type,
        description,
        price,
        company,
        note

    });

}

// Uložíme nový seznam do položky
const previousHistory = item.serviceHistory;

item.serviceHistory = updatedHistory;

        try{

            localStorage.setItem(
                "assets",
                JSON.stringify(assets)
            );

        }catch(error){

            item.serviceHistory = previousHistory;

            console.error("Chyba ukládání servisu:", error);

            alert(
                "Servisní záznam se nepodařilo uložit. " +
                "Zkontroluj dostupné místo v úložišti."
            );

            return;
        }

        serviceModal.classList.add("hidden");
        editingServiceId = null;
        vykresliServisniHistorii();

    });

}

// ======================================================
// VYKRESLENÍ HISTORIE
// ======================================================

function vykresliServisniHistorii(){

    if(!item || !serviceList || !serviceTotal){
        return;
    }

    serviceList.innerHTML = "";

    const history = item.serviceHistory || [];

    if(history.length === 0){

        const empty = document.createElement("p");

        empty.className = "service-empty";

        empty.textContent =
            "Zatím nejsou evidovány žádné opravy ani servisní zásahy.";

        serviceList.appendChild(empty);

    }

    const sortedHistory = [...history].sort(
        (a, b) => b.date.localeCompare(a.date)
    );

    sortedHistory.forEach(record => {

        const card = document.createElement("div");

        card.className = "service-record";

        const title = document.createElement("strong");
        title.textContent = record.description;

        const details = document.createElement("p");

        const formattedDate =
            new Date(record.date + "T12:00:00")
                .toLocaleDateString("cs-CZ");

        details.textContent =
            formattedDate + " | " + record.type;

        const price = document.createElement("p");

        price.textContent =
            Number(record.price).toLocaleString("cs-CZ") + " Kč";

        card.appendChild(title);
        card.appendChild(details);
        card.appendChild(price);

        if(record.company){

            const company = document.createElement("p");

            company.textContent = record.company;

            card.appendChild(company);

        }

        if(record.note){

            const note = document.createElement("p");

            note.textContent = record.note;

            card.appendChild(note);

        }

// Tlačítko pro úpravu záznamu
    const editRecordButton = document.createElement("button");
    
    editRecordButton.type = "button";
    editRecordButton.className = "service-edit-button";
    
    editRecordButton.innerHTML = `
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true">

        <path d="M12 20h9"></path>
        <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"></path>

    </svg>
`;
    
    editRecordButton.title = "Upravit servisní záznam";
    editRecordButton.setAttribute(
        "aria-label",
        "Upravit servisní záznam"
);

    editRecordButton.addEventListener("click", function(){
        upravServisniZaznam(record.id);
});

// Kontejner pro tlačítka
    const serviceActions = document.createElement("div");

    serviceActions.className = "service-actions";

// Tlačítko smazání
    const deleteRecordButton = document.createElement("button");

    deleteRecordButton.type = "button";
    deleteRecordButton.className = "service-delete-button";

    deleteRecordButton.title = "Smazat servisní záznam";

    deleteRecordButton.setAttribute(
        "aria-label",
        "Smazat servisní záznam"
);

// Ikona koše
    deleteRecordButton.innerHTML = `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14H6L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
            <path d="M9 6V4h6v2"></path>

        </svg>
`;

// Kliknutí na koš
    deleteRecordButton.addEventListener("click", function(){

        smazServisniZaznam(record.id);

});

// Přidání obou tlačítek
    serviceActions.appendChild(editRecordButton);
    serviceActions.appendChild(deleteRecordButton);

    card.appendChild(serviceActions);

    serviceList.appendChild(card);

    });

    // Celkové náklady
    const total = history.reduce(
        (sum, record) => sum + (Number(record.price) || 0),
        0
    );

    serviceTotal.textContent =
        "Celkové náklady na opravy: " +
        total.toLocaleString("cs-CZ") +
        " Kč";

}

// První vykreslení po načtení stránky
if(item){
    vykresliServisniHistorii();
}

// ======================================================
// ÚPRAVA SERVISNÍHO ZÁZNAMU
// ======================================================

function upravServisniZaznam(recordId){

    if(!item){
        return;
    }

    const record = item.serviceHistory.find(
        entry => entry.id === recordId
    );

    if(!record){
        return;
    }

    editingServiceId = recordId;

    document.querySelector(
        "#service-modal h2"
    ).textContent = "Upravit servisní záznam";

    document.getElementById("service-date").value =
        record.date || "";

    document.getElementById("service-type").value =
        record.type || "Oprava";

    document.getElementById("service-description").value =
        record.description || "";

    document.getElementById("service-price").value =
        record.price ?? "";

    document.getElementById("service-company").value =
        record.company || "";

    document.getElementById("service-note").value =
        record.note || "";

    saveServiceButton.textContent = "Uložit změny";

    serviceModal.classList.remove("hidden");
}

// ======================================================
// SMAZÁNÍ SERVISNÍHO ZÁZNAMU
// ======================================================

let serviceRecordToDelete = null;

const deleteServiceModal =
    document.getElementById("delete-service-modal");

const cancelDeleteService =
    document.getElementById("cancel-delete-service");

const confirmDeleteService =
    document.getElementById("confirm-delete-service");

// Otevření potvrzovacího okna
function smazServisniZaznam(recordId){

    if(!item || !Array.isArray(item.serviceHistory)){
        return;
    }

    const record = item.serviceHistory.find(
        entry => entry.id === recordId
    );

    if(!record || !deleteServiceModal){
        return;
    }

    serviceRecordToDelete = recordId;

    document.getElementById("delete-service-name").textContent =
        record.description;

    document.getElementById("delete-service-date").textContent =
        new Date(record.date + "T12:00:00")
            .toLocaleDateString("cs-CZ");

    deleteServiceModal.classList.remove("hidden");
}

// Zrušení mazání
if(cancelDeleteService){

    cancelDeleteService.addEventListener("click", function(){

        serviceRecordToDelete = null;
        deleteServiceModal.classList.add("hidden");

    });

}

// Potvrzení mazání
if(confirmDeleteService){

    confirmDeleteService.addEventListener("click", function(){

        if(serviceRecordToDelete === null || !item){
            return;
        }

        const record = item.serviceHistory.find(
            entry => entry.id === serviceRecordToDelete
        );

        if(!record){
            return;
        }

        // Záloha před smazáním
        try{

            createAutoBackup(
                "Před smazáním servisního záznamu: " +
                record.description
            );

        }catch(error){

            console.error("Chyba zálohování:", error);

            alert("Nepodařilo se vytvořit zálohu.");
            return;
        }

        const previousHistory = item.serviceHistory;

        item.serviceHistory = previousHistory.filter(
            entry => entry.id !== serviceRecordToDelete
        );

        try{

            localStorage.setItem(
                "assets",
                JSON.stringify(assets)
            );

        }catch(error){

            item.serviceHistory = previousHistory;

            console.error("Chyba mazání servisu:", error);

            alert("Servisní záznam se nepodařilo smazat.");
            return;
        }

        serviceRecordToDelete = null;

        deleteServiceModal.classList.add("hidden");

        vykresliServisniHistorii();

    });

}