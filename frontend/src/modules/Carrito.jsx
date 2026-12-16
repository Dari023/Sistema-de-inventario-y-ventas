import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/Api";
import { toast } from 'react-toastify';
import "../styles/carrito.css";
export const Carrito = () => {
  const [carrito, setCarrito] = useState(null);
  const [parametros] = useSearchParams();
  const pagoCancelado = parametros.get('pago') === 'cancelado';

  const cargarCarrito = () => {
    api.get("carrito/")
      .then((response) => { setCarrito(response.data);
        window.dispatchEvent(new Event("carrito-actualizado"));
      })

      .catch((error) => console.log(error));
  };

  useEffect(() => {
    cargarCarrito();
  }, []);

  const actualizarCantidad = (item, cantidad) => {
    const datos = {producto_id: item.producto_id, cantidad};

    if (item.variante_id != null) {
      datos.variante_id = item.variante_id;
    }

    api.post('carrito/', datos)
      .then(() => cargarCarrito())
      .catch((error) =>
        toast.error(error.response?.data?.error || 'Error al Actualizar la Cantidad')
      );
  };
const eliminarProducto = (detalleId) => {
  api.delete('carrito/', { data: { detalle_id: detalleId } })
    .then(() => cargarCarrito())
    .catch((error) =>
      toast.error(error.response?.data?.error || 'No se Pudo Eliminar el Producto')
    );
};

  const cancelarCompra = () => {
  api.delete("carrito/")
    .then((response) => {
      toast.success(response.data.mensaje);
      cargarCarrito();
    })
    .catch((error) => console.log(error));
  };
  const formatoPrecio = (valor) =>
    Number(valor).toLocaleString("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    });

  if (!carrito) return <div>Cargando Carrito</div>;

  return (
    <section className="carrito">
        <header className="carrito-cabecera">
          <h1>MI CARRITO</h1>
          <p>Revisa tus productos antes de continuar</p>
        </header>

        {pagoCancelado && (
          <div className='alert alert-warning' role='status'>
            <strong>El Pago se Canceló</strong>{' '}
            Puedes Volver a Intentarlo Desde Continuar al Pago
          </div>
        )}

        {carrito.detalles && carrito.detalles.length > 0 ? (
          <div className="carrito-contenido">
            <div className="carrito-panel">
              <h2>Productos ({carrito.detalles.length})</h2>

              <div className="carrito-columnas">
                <span>Producto</span>
                <span>Cantidad</span>
                <span>Subtotal</span>
              </div>

              <ul className="carrito-lista">
                {carrito.detalles.map((item) => (
                  <li key={item.id} className="carrito-producto">
                    <div className="carrito-producto-info">
                      {item.producto_imagen && (
                        <img src={item.producto_imagen} alt={item.producto_nombre} className="carrito-imagen"/>
                      )}

                      <div className="carrito-producto-texto">
                        <h3>{item.producto_nombre}</h3>
                          {item.talla && <span> · Talla {item.talla}</span>}
                        <p>
                          Precio unitario: {formatoPrecio(item.precio_unitario)}
                        </p>

                        {Number(item.descuento_unitario) > 0 && (
                          <p className="small text-secondary">
                            Antes: <del>{formatoPrecio(item.precio_original_unitario)}</del>
                            {' · '}Ahorro: {formatoPrecio(item.descuento_total)}
                          </p>
                        )}

                        <button type="button" className="carrito-eliminar" onClick={() => eliminarProducto(item.id)}>
                          Eliminar
                        </button>
                      </div>
                    </div>

                    <div className="carrito-cantidad">
                      <button type="button" onClick={() => actualizarCantidad(item, -1)} disabled={item.cantidad <= 1}>
                        −
                      </button>

                      <span>{item.cantidad}</span>

                      <button type="button" onClick={() => actualizarCantidad(item, 1)}>
                        +
                      </button>
                    </div>

                    <strong className="carrito-subtotal">
                      {formatoPrecio(item.subtotal)}
                    </strong>
                  </li>
                ))}
              </ul>

              <div className="carrito-acciones">
                <Link to="/catalogo" className="carrito-seguir">
                  Seguir Comprando
                </Link>

                <button type="button" className="carrito-vaciar" onClick={cancelarCompra}>
                  Vaciar Carrito
                </button>
              </div>
            </div>

            <aside className="carrito-panel carrito-resumen">
              <h2>Resumen de compra</h2>

              <div className="carrito-resumen-fila">
                <span>Productos ({carrito.detalles.length})</span>
                <span>{formatoPrecio(carrito.total)}</span>
              </div>

              <div className="carrito-total">
                <span>Total</span>
                <strong>{formatoPrecio(carrito.total)}</strong>
              </div>

              <Link to="/checkout" className="btn boton-principal carrito-pagar">
                Continuar al Pago 
              </Link>
            </aside>
          </div>
        ) : (
          <div className="carrito-panel carrito-vacio">
            <h2>Tu carrito está vacío</h2>
            <p>Explora el catálogo y encuentra tu próximo favorito.</p>

            <Link to="/catalogo" className="btn boton-principal">
              Ir al catálogo
            </Link>
          </div>
        )}
      </section>
  );
};