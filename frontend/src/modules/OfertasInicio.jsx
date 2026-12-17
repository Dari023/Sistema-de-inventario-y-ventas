import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/Api';

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

const formatoDescuento = new Intl.NumberFormat('es-CL', {
  style: 'percent',
  maximumFractionDigits: 1,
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
            .filter((opcion) => {
              const precioOriginal = Number(opcion.precio);
              const precioFinal = Number(opcion.precio_final);

              return (
                Number(opcion.stock_actual) > 0 &&
                Number.isFinite(precioOriginal) &&
                Number.isFinite(precioFinal) &&
                precioFinal > 0 &&
                precioFinal < precioOriginal
              );
            })
            .sort((a, b) => Number(a.precio_final) - Number(b.precio_final));

          if (!oferta) continue;

          const precioOriginal = Number(oferta.precio);
          const precioFinal = Number(oferta.precio_final);
          const descuento = (precioOriginal - precioFinal) / precioOriginal;

          productosEnOferta.push({
            producto,
            tieneTallas,
            precioOriginal,
            precioFinal,
            descuento,
          });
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
    <section className='mt-5' aria-labelledby='titulo-ofertas'>
      <h2 id='titulo-ofertas' className='text-center mb-4' style={{ fontWeight: 900 }}>
        OFERTAS
      </h2>

      <div className='row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4'>
        {ofertas.map(({producto, tieneTallas, precioOriginal, precioFinal, descuento
        }) => (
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

                <div className='oferta-precios'>
                  {tieneTallas && <small>Desde</small>}

                  <strong className='oferta-precio-actual'>
                    {formatoPrecio.format(precioFinal)}
                  </strong>

                  <span className='oferta-descuento'>
                    −{formatoDescuento.format(descuento)}
                  </span>

                  <span className='oferta-precio-anterior'>
                    Antes {formatoPrecio.format(precioOriginal)}
                    {tieneTallas && ' en la talla en oferta'}
                  </span>
                </div>

                <Link to={`/producto/${producto.id}`} className='btn boton-secundario boton-texto-blanco mt-auto align-self-start'>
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