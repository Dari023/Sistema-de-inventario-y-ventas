document.addEventListener("DOMContentLoaded", function () {
    const desde = document.getElementById("desde");
    const hasta = document.getElementById("hasta");

    if (!desde || !hasta) return;

    function validarFechas() {
        hasta.min = desde.value;
        desde.max = hasta.value;

        if (desde.value && hasta.value && desde.value > hasta.value) {
            hasta.setCustomValidity("La Fecha Hasta no Puede ser Anterior a la Fecha Desde");
        } else {
            hasta.setCustomValidity("");
        }
    }

    desde.addEventListener("change", validarFechas);
    hasta.addEventListener("change", validarFechas);
    desde.addEventListener("input", validarFechas);
    hasta.addEventListener("input", validarFechas);

    validarFechas();
});
