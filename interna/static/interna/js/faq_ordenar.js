document.addEventListener("DOMContentLoaded", function () {
    const lista = document.getElementById("faq-lista");
    const estado = document.getElementById("faq-estado-orden");

    if (!lista || !lista.dataset.urlOrdenar) return;

    let arrastrada = null;
    let ordenInicial = "";
    let temporizador = null;

    const tarjetas = () => Array.from(lista.querySelectorAll(".faq-admin-tarjeta"));
    const ordenActual = () => tarjetas().map((tarjeta) => tarjeta.dataset.id).join(",");

    function mostrarEstado(texto, tipo) {
        clearTimeout(temporizador);
        estado.textContent = texto;
        estado.className = "faq-admin-estado-orden " + (tipo || "");

        if (tipo === "exito") {
            temporizador = setTimeout(() => {
                estado.textContent = "";
            }, 2500);
        }
    }

    function actualizarFlechas() {
        const todas = tarjetas();

        todas.forEach((tarjeta, indice) => {
            tarjeta.querySelector('[data-mover="-1"]').disabled = indice === 0;
            tarjeta.querySelector('[data-mover="1"]').disabled = indice === todas.length - 1;
        });
    }

    async function guardar(ordenAnterior) {
        const ids = tarjetas().map((tarjeta) => Number(tarjeta.dataset.id));

        lista.classList.add("guardando");
        mostrarEstado("Guardando el orden...");

        try {
            const respuesta = await fetch(lista.dataset.urlOrdenar, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRFToken": lista.dataset.csrf,
                },
                body: JSON.stringify({ ids: ids }),
            });

            if (!respuesta.ok) throw new Error();

            const datos = await respuesta.json();

            tarjetas().forEach((tarjeta) => {
                const posicion = tarjeta.querySelector(".faq-admin-posicion strong");

                if (posicion && datos.orden[tarjeta.dataset.id]) {
                    posicion.textContent = datos.orden[tarjeta.dataset.id];
                }
            });

            mostrarEstado("Orden Guardado", "exito");
        } catch (error) {
            const porId = {};
            tarjetas().forEach((tarjeta) => {
                porId[tarjeta.dataset.id] = tarjeta;
            });
            ordenAnterior.split(",").forEach((id) => lista.appendChild(porId[id]));
            mostrarEstado("No se Pudo Guardar el Orden, Inténtalo Nuevamente", "error");
        } finally {
            lista.classList.remove("guardando");
            actualizarFlechas();
        }
    }

    lista.addEventListener("click", function (evento) {
        const boton = evento.target.closest("[data-mover]");
        if (!boton) return;

        const tarjeta = boton.closest(".faq-admin-tarjeta");
        const anterior = ordenActual();

        if (boton.dataset.mover === "-1" && tarjeta.previousElementSibling) {
            lista.insertBefore(tarjeta, tarjeta.previousElementSibling);
        } else if (boton.dataset.mover === "1" && tarjeta.nextElementSibling) {
            lista.insertBefore(tarjeta.nextElementSibling, tarjeta);
        } else {
            return;
        }

        actualizarFlechas();
        if (boton.disabled) {
            tarjeta.querySelector("[data-mover]:not(:disabled)")?.focus();
        } else {
            boton.focus();
        }

        guardar(anterior);
    });

    let punteroY = 0;
    let animacion = null;

    function reubicar() {
        const otras = tarjetas().filter((tarjeta) => tarjeta !== arrastrada);
        const siguiente = otras.find((tarjeta) => {
            const caja = tarjeta.getBoundingClientRect();
            return punteroY < caja.top + caja.height / 2;
        });

        if (siguiente) {
            if (arrastrada.nextElementSibling !== siguiente) lista.insertBefore(arrastrada, siguiente);
        } else if (lista.lastElementChild !== arrastrada) {
            lista.appendChild(arrastrada);
        }
    }

    function desplazarCerca() {
        if (!arrastrada) return;

        const margen = 80;
        let paso = 0;

        if (punteroY < margen) paso = -Math.ceil((margen - punteroY) / 6);
        else if (punteroY > window.innerHeight - margen) paso = Math.ceil((punteroY - (window.innerHeight - margen)) / 6);

        if (paso !== 0) {
            window.scrollBy({ top: paso, behavior: "instant" });
            reubicar();
        }
    }

    function terminar(cancelado) {
        if (!arrastrada) return;

        clearInterval(animacion);
        arrastrada.classList.remove("arrastrando");
        document.body.classList.remove("faq-arrastrando");
        arrastrada = null;

        if (cancelado) {
            const porId = {};
            tarjetas().forEach((tarjeta) => {
                porId[tarjeta.dataset.id] = tarjeta;
            });
            ordenInicial.split(",").forEach((id) => lista.appendChild(porId[id]));
        }

        actualizarFlechas();

        if (!cancelado && ordenActual() !== ordenInicial) {
            guardar(ordenInicial);
        }
    }

    lista.addEventListener("pointerdown", function (evento) {
        const asa = evento.target.closest(".faq-admin-asa");
        if (!asa || evento.button !== 0 || lista.classList.contains("guardando")) return;

        evento.preventDefault();

        try {
            asa.setPointerCapture(evento.pointerId);
        } catch (error) {
        }


        arrastrada = asa.closest(".faq-admin-tarjeta");
        ordenInicial = ordenActual();
        punteroY = evento.clientY;
        arrastrada.classList.add("arrastrando");
        document.body.classList.add("faq-arrastrando");
        animacion = setInterval(desplazarCerca, 16);
    });

    lista.addEventListener("pointermove", function (evento) {
        if (!arrastrada) return;

        punteroY = evento.clientY;
        reubicar();
    });

    lista.addEventListener("pointerup", () => terminar(false));
    lista.addEventListener("pointercancel", () => terminar(true));
    lista.addEventListener("dragstart", (evento) => evento.preventDefault());

    document.addEventListener("keydown", function (evento) {
        if (evento.key === "Escape") terminar(true);
    });

    actualizarFlechas();
});
