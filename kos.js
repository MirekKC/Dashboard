const trashList =
    document.getElementById(
        "trash-list"
    );

const deletedAssets =
    JSON.parse(
        localStorage.getItem(
            "deletedAssets"
        )
    ) || [];

if(deletedAssets.length === 0){

    trashList.innerHTML =
        "<p>Koš je prázdný.</p>";

}else{

    deletedAssets.forEach(
        item => {

            trashList.innerHTML += `
                <div>
                    <h3>${item.name}</h3>
                    <p>${item.category}</p>
                </div>
            `;

        }
    );

}// JavaScript Document
