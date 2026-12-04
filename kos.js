console.log("KOS VERSION TEST");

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

const deletedAssets =
    JSON.parse(localStorage.getItem("deletedAssets")) || [];

const trashList =
    document.getElementById("trash-list");

const deleteModal =
    document.getElementById("delete-modal");

const deleteItemName =
    document.getElementById("delete-item-name");

const cancelDelete =
    document.getElementById("cancel-delete");

const confirmDelete =
    document.getElementById("confirm-delete");

let assetToDelete = null;


if(deletedAssets.length === 0){

    trashList.innerHTML =
        `
        <p class="empty-trash">
            Koš je prázdný.
        </p>
        `;
}

else{

    deletedAssets.forEach(asset => {

        const card =
            document.createElement("div");

        card.className = "asset-card";

        card.innerHTML = `
            <h3>${asset.name}</h3>
            <p>${asset.category}</p>
            <p>${asset.price} ${asset.currency}</p>
            
            <p class="deleted-date">
                Smazáno: ${
                    asset.deletedAt
                        ? new Date(asset.deletedAt)
                            .toLocaleString("cs-CZ")
                        : "Neznámé"
                }
            </p>

        <div class="trash-actions">

            <button class="restore-btn">
                Obnovit
            </button>

            <button class="delete-permanently-btn">
                Smazat trvale
            </button>

        </div>
        `;

        const restoreButton =
            card.querySelector(".restore-btn");
        
        const deleteButton =
            card.querySelector(".delete-permanently-btn");

        restoreButton.addEventListener("click", () => {

            const assets =
                JSON.parse(localStorage.getItem("assets")) || [];

            assets.push(asset);

            localStorage.setItem(
                "assets",
                JSON.stringify(assets)
            );

            const updatedDeletedAssets =
                deletedAssets.filter(
                    item => item.id !== asset.id
                );

            localStorage.setItem(
                "deletedAssets",
                JSON.stringify(updatedDeletedAssets)
            );

            location.reload();

        });
        
        deleteButton.addEventListener("click", () => {

    assetToDelete = asset;

    deleteItemName.textContent =
        asset.name;

    deleteModal.classList.remove(
        "hidden"
    );
});
        trashList.appendChild(card);
    });
}

if(cancelDelete){

    cancelDelete.addEventListener(
        "click",
        function(){

            deleteModal.classList.add(
                "hidden"
            );

            assetToDelete = null;

        }
    );

}

if(confirmDelete){

    confirmDelete.addEventListener(
        "click",
        function(){

            createAutoBackup(
                "Před trvalým smazáním položky " + assetToDelete.name
            );

            const updatedDeletedAssets =
                deletedAssets.filter(
                    item => item.id !== assetToDelete.id
                );

            localStorage.setItem(
                "deletedAssets",
                JSON.stringify(updatedDeletedAssets)
            );

            location.reload();

        }
    );

}