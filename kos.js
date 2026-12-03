const deletedAssets =
    JSON.parse(localStorage.getItem("deletedAssets")) || [];

const trashList =
    document.getElementById("trash-list");

if(deletedAssets.length === 0){

    trashList.innerHTML =
        "<p>Koš je prázdný.</p>";

}else{

    deletedAssets.forEach(asset => {

        const card =
            document.createElement("div");

        card.className = "asset-card";

        card.innerHTML = `
            <h3>${asset.name}</h3>
            <p>${asset.category}</p>
            <p>${asset.price} ${asset.currency}</p>

            <button class="restore-btn">
                Obnovit
            </button>
        `;

        const restoreButton =
            card.querySelector(".restore-btn");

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

        trashList.appendChild(card);

    });

}