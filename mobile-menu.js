const menuToggle =
    document.getElementById(
        "menu-toggle"
    );

const sidebar =
    document.querySelector(
        ".sidebar"
    );

const overlay =
    document.getElementById(
        "mobile-overlay"
    );

if(menuToggle){

    menuToggle.addEventListener(
        "click",
        function(){

            sidebar.classList.add(
                "open"
            );

            overlay.classList.remove(
                "hidden"
            );

        }
    );

}

if(overlay){

    overlay.addEventListener(
        "click",
        function(){

            sidebar.classList.remove(
                "open"
            );

            overlay.classList.add(
                "hidden"
            );

        }
    );

}