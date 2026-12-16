const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

const formatoDescuento = new Intl.NumberFormat('es-CL', {
  style: 'percent',
  maximumFractionDigits: 1,
});

export const PrecioProducto = ({original, final, desde = false, enDetalle = false
}) => {
  const precioOriginal = Number(original);
  const precioFinal = Number(final);
  const conDescuento =
    Number.isFinite(precioOriginal) &&
    Number.isFinite(precioFinal) &&
    precioFinal > 0 &&
    precioFinal < precioOriginal;

  const ahorro = conDescuento
    ? (precioOriginal - precioFinal) / precioOriginal
    : 0;

  const textoDescuento = ahorro < 0.001
    ? 'Descuento < 0,1 %'
    : enDetalle
      ? `Aprovecha un ${formatoDescuento.format(ahorro)} de Descuento${desde ? ' en la Talla en Oferta' : ''}`
      : `−${formatoDescuento.format(ahorro)}`;

  return (
    <div className='oferta-precios mb-3'>
      {desde && <small>Desde</small>}

      <strong className='oferta-precio-actual'>
        {formatoPrecio.format(precioFinal)}
      </strong>

      {conDescuento && (
        <>
          <span className='oferta-descuento'>{textoDescuento}</span>
          <span className='oferta-precio-anterior'>
            Antes {formatoPrecio.format(precioOriginal)}
            {desde && ' en la Misma Talla'}
          </span>
        </>
      )}
    </div>
  );
};