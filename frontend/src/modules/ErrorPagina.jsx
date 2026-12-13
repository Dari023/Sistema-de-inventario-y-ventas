import { Link } from "react-router-dom";

const ERRORES = {
  403: {
    titulo: "Acceso denegado",
    mensaje: "No tienes permisos para ver esta sección.",
  },
  404: {
    titulo: "Página no encontrada",
    mensaje: "La ruta o recurso que buscas no existe.",
  },
  500: {
    titulo: "Error del servidor",
    mensaje: "Ocurrió un problema inesperado. Intenta nuevamente más tarde.",
  },
};

export const ErrorPagina = ({ codigo = 404 }) => {
  const info = ERRORES[codigo] ?? ERRORES[404];

  return (
    <section className="text-center py-5">
      <h1 className="display-1 fw-bold">{codigo}</h1>
      <h2 className="mb-3">{info.titulo}</h2>
      <p className="text-secondary mb-4">{info.mensaje}</p>
      <Link to="/" className="btn btn-dark">
        Volver al inicio
      </Link>
    </section>
  );
};
