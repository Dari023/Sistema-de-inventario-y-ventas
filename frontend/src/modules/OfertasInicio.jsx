import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/Api';

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

export const OfertasInicio = () => {
  const [ofertas, setOfertas] = useState([]);

  useEffect(() => {
    let vigente = true;

    api.get('productos/')
      .then(({ data }) => {
        if (!vigente) return;

        const productosEnOferta = [];

        for (const producto of data) {
          const tieneTallas = Boolean(producto.variantes?.length);
          const opciones = tieneTallas ? producto.variantes : [producto];

          const [oferta] = opciones
            .filter(opcion =>
              Number(opcion.stock_actual) > 0 &&
              Number(opcion.precio_final) < Number(opcion.precio)
            )
            .sort((a, b) => Number(a.precio_final) - Number(b.precio_final));

          if (oferta) {
            productosEnOferta.push({
              producto,
              tieneTallas,
              precioOriginal: Number(oferta.precio),
              precioFinal: Number(oferta.precio_final),
            });
          }
        }

        productosEnOferta.sort((a, b) =>
          a.producto.nombre.localeCompare(b.producto.nombre, 'es')
        );

        setOfertas(productosEnOferta.slice(0, 3));
      })
      .catch(() => {
        if (vigente) setOfertas([]);
      });

    return () => {
      vigente = false;
    };
  }, []);

  if (ofertas.length === 0) return null;

  return (
    <section className='mt-5'>
      <h2 id='titulo-ofertas' className='text-center mb-4'>
        OFERTAS
      </h2>

      <div className='row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4'>
        {ofertas.map(({ producto, tieneTallas, precioOriginal, precioFinal }) => (
          <div className='col' key={producto.id}>
            <article className='card producto-tarjeta h-100'>
              <div className='producto-imagen-contenedor'>
                {producto.imagen ? (
                  <img src={producto.imagen} alt={producto.nombre} className='producto-imagen' loading='lazy'/>
                ) : (
                  <div className='producto-sin-imagen'>Sin Imagen</div>
                )}
              </div>

              <div className='card-body d-flex flex-column p-4'>
                <h3 className='h5 producto-nombre'>{producto.nombre}</h3>

                <p className='mb-3'>
                  {tieneTallas && <small className='me-2'>Desde</small>}
                  <del className='text-secondary me-2'>
                    {formatoPrecio.format(precioOriginal)}
                  </del>
                  <strong>{formatoPrecio.format(precioFinal)}</strong>
                </p>

                <Link to={`/producto/${producto.id}`} className='btn boton-secundario mt-auto align-self-start'>
                  Ver Producto
                </Link>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
};