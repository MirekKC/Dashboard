const deletedAssets =
    JSON.parse(
        localStorage.getItem("deletedAssets")
    ) || [];

const trashList =
    document.getElementById("trash-list");

if(deletedAssets.length === 0){

    trashList.innerHTML = `
        <p>Koš je prázdný.</p>
    `;

}else{

    deletedAssets.forEach(asset => {

        const card =
            document.createElement("div");

        card.className = "asset-card";

        card.innerHTML = `
            <h3>${asset.name}</h3>
            <p>${asset.category}</p>
        `;

        trashList.appendChild(card);

    });

}