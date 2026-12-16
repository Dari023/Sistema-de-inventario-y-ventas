document.addEventListener("DOMContentLoaded", function () {
    const datos = document.getElementById("datos-recetas");
    const formulario = document.getElementById("form-fabricar");

    if (!datos || !formulario) return;

    const recetas = JSON.parse(datos.textContent);
    const campoCantidad = formulario.elements.namedItem("cantidad");
    const campoVariante = formulario.elements.namedItem("variante");
    const cuerpo = document.querySelector("#tabla-fabricar tbody");
    const costoTotal = document.getElementById("fabricar-costo");
    const maximo = document.getElementById("fabricar-maximo");
    const aviso = document.getElementById("fabricar-aviso");
    const boton = document.getElementById("fabricar-boton");
    const ayuda = document.getElementById("fabricar-ayuda");

    const numero = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 3 });
    const pesos = new Intl.NumberFormat("es-CL", {
        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 0
    });

    function redondear(valor) {
        return Math.round(valor * 1000) / 1000;
    }

    function celda(fila, texto) {
        const td = document.createElement("td");
        td.textContent = texto;
        fila.appendChild(td);
        return td;
    }

    function mostrarFilaUnica(texto) {
        cuerpo.replaceChildren();
        const fila = document.createElement("tr");
        const td = celda(fila, texto);
        td.colSpan = 7;
        cuerpo.appendChild(fila);
    }

    function actualizar() {
        const clave = campoVariante ? campoVariante.value : "";
        const cantidad = Number(campoCantidad.value);
        const cantidadValida = Number.isInteger(cantidad) && cantidad >= 1;
        const materiales = recetas[clave];
        const problemas = [];

        if (campoVariante && campoVariante.tagName === "SELECT") {
            ayuda.hidden = Boolean(clave);
        }

        costoTotal.textContent = "—";
        maximo.textContent = "—";

        if (materiales === undefined) {
            mostrarFilaUnica("Selecciona una talla para ver los materiales.");
            aviso.hidden = true;
            boton.disabled = true;
            return;
        }

        if (materiales.length === 0) {
            mostrarFilaUnica("Esta receta no tiene materiales registrados.");
            aviso.textContent = "Agrega materiales a la receta del producto antes de fabricar.";
            aviso.hidden = false;
            boton.disabled = true;
            return;
        }

        cuerpo.replaceChildren();
        let costo = 0;
        let maximoFabricable = Infinity;

        materiales.forEach(function (material) {
            const porUnidad = Number(material.por_unidad);
            const stock = Number(material.stock);
            const consumo = cantidadValida ? redondear(porUnidad * cantidad) : 0;
            const restante = redondear(stock - consumo);
            const fila = document.createElement("tr");

            costo += consumo * Number(material.costo);

            if (porUnidad > 0) {
                maximoFabricable = Math.min(maximoFabricable, Math.floor(redondear(stock / porUnidad)));
            }

            celda(fila, material.nombre);
            celda(fila, numero.format(porUnidad) + " " + material.unidad);
            celda(fila, cantidadValida ? numero.format(consumo) + " " + material.unidad : "—");
            celda(fila, numero.format(stock) + " " + material.unidad);
            celda(fila, cantidadValida ? numero.format(restante) + " " + material.unidad : "—");
            celda(fila, cantidadValida ? pesos.format(consumo * Number(material.costo)) : "—");

            const estado = celda(fila, "");
            const etiqueta = document.createElement("span");
            etiqueta.className = "estado";

            if (!material.activa) {
                etiqueta.classList.add("estado-deshabilitado");
                etiqueta.textContent = "Deshabilitada";
                problemas.push(material.nombre + " está deshabilitada.");
            } else if (cantidadValida && restante < 0) {
                etiqueta.classList.add("estado-agotado");
                etiqueta.textContent = "Insuficiente";
                problemas.push("Falta " + numero.format(-restante) + " " + material.unidad + " de " + material.nombre + ".");
            } else {
                etiqueta.classList.add("estado-activo");
                etiqueta.textContent = "Suficiente";
            }

            estado.appendChild(etiqueta);
            cuerpo.appendChild(fila);
        });

        maximo.textContent = Number.isFinite(maximoFabricable)
            ? numero.format(maximoFabricable) + " unidad(es)"
            : "—";

        if (cantidadValida) {
            costoTotal.textContent = pesos.format(costo);
        } else if (campoCantidad.value !== "") {
            problemas.push("Ingresa una cantidad entera mayor que cero.");
        }

        aviso.textContent = problemas.join(" ");
        aviso.hidden = problemas.length === 0;
        boton.disabled = problemas.length > 0 || !cantidadValida;
    }

    campoCantidad.addEventListener("input", actualizar);

    if (campoVariante) {
        campoVariante.addEventListener("change", actualizar);
    }

    actualizar();
});
