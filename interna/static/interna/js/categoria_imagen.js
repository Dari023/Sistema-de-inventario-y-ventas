document.addEventListener("DOMContentLoaded", function () {
    const campo = document.querySelector('.formulario-categoria input[type="file"]');
    const figura = document.getElementById("categoria-imagen");
    const vista = document.getElementById("categoria-imagen-vista");
    const texto = document.getElementById("categoria-imagen-texto");
    const quitar = document.querySelector('.categoria-imagen-quitar input[type="checkbox"]');

    if (!campo || !figura || !vista) return;

    const imagenActual = vista.getAttribute("src");
    let urlTemporal = null;

    function mostrar() {
        if (urlTemporal) {
            URL.revokeObjectURL(urlTemporal);
            urlTemporal = null;
        }

        const archivo = campo.files[0];

        if (archivo && archivo.type.startsWith("image/")) {
            urlTemporal = URL.createObjectURL(archivo);
            vista.src = urlTemporal;
            texto.textContent = "Vista Previa de la Nueva Imagen";
            figura.hidden = false;
            figura.style.opacity = "";

            if (quitar) {
                quitar.checked = false;
            }

            return;
        }

        if (imagenActual) {
            vista.src = imagenActual;
            texto.textContent = quitar && quitar.checked ? "Se Quitará al Guardar" : "Imagen Actual";
            figura.hidden = false;
            figura.style.opacity = quitar && quitar.checked ? "0.4" : "";
        } else {
            vista.removeAttribute("src");
            figura.hidden = true;
        }
    }

    campo.addEventListener("change", mostrar);

    if (quitar) {
        quitar.addEventListener("change", function () {
            if (quitar.checked) {
                campo.value = "";
            }

            mostrar();
        });
    }
});
