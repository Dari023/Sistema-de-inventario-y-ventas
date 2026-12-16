import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/Api';
import bannerTienda from "../assets/Portada.png";
import '../styles/FAQ.css';
import fotoSobreNosotros from '../assets/fundadora.jpeg';
import { OfertasInicio } from './OfertasInicio';

export const Inicio = () => {
  const [preguntas, setPreguntas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash]);

  useEffect(() => {
    let paginaActiva = true;

    api
      .get('preguntas-frecuentes/')
      .then((response) => {
        if (paginaActiva) {
          setPreguntas(response.data);
        }
      })
      .catch(() => {
        if (paginaActiva) {
          setError('No Pudimos Cargar las Preguntas Frecuentes');
        }
      })
      .finally(() => {
        if (paginaActiva) {
          setCargando(false);
        }
      });

    return () => {
      paginaActiva = false;
    };
  }, []);

  return (
    <section>
      <div className='catalogo-banner mb-4 mb-md-5'>
        <img src={bannerTienda} className="catalogo-banner-imagen"/>
      </div>

      <div className="text-center mx-auto mb-5">
        <p className="text-secondary mb-4">
          Descubre nuestros productos hechos a mano y encuentra tu próximo favorito
        </p>

        <Link to='/catalogo' className="btn boton-principal px-4 py-3">
          Explorar Catálogo
        </Link>
      </div>

      <div className='container'>
        <OfertasInicio />
      </div>

      <section id='sobre-nosotros' className='sobre-nosotros'>
        <figure className='sobre-nosotros-retrato'>
          <img src={fotoSobreNosotros} alt='Retrato de la fundadora' loading='lazy' className='sobre-nosotros-foto'/>
          <figcaption>Alejandra, Fundadora de Amigos del Vuelo</figcaption>
        </figure>

        <div className='sobre-nosotros-texto'>
          <h2 id='titulo-sobre-nosotros'>Amigos del Vuelo</h2>

          <p>
            Soy profesora de matemáticas y fundadora de La Tienda de los Amigos del
            Vuelo. La tienda nació mientras viajaba en kombi con mi familia perruna.
            Mis tejidos, hechos con fibras naturales y colores vibrantes, reflejan
            la libertad y la alegría de esa etapa.
          </p>

          <p>
            Mi misión es compartir lo que sé a través de talleres de crochet y
            acompañar a más mujeres que quieran emprender con este oficio. Así,
            transformamos hilos en historias de vida.
          </p>

          <Link to='/contacto' className='btn boton-secundario'>
            Enviar una Consulta
          </Link>
        </div>
      </section>

      <section id='preguntas-frecuentes' className='faq-inicio'>
        <div className='faq-inicio-cabecera'>
          <h2 style={{ fontWeight: 900 }}>PREGUNTAS FRECUENTES</h2>
          <p>Resuelve tus Dudas Antes de Comprar</p>
        </div>

        {cargando && <p>Cargando Preguntas Frecuentes</p>}

        {error && <p>{error}</p>}

        {!cargando && !error && preguntas.length === 0 && (
          <p>No hay Preguntas Frecuentes Disponibles</p>
        )}

        <div className='faq-inicio-lista'>
          {preguntas.map((pregunta) => (
            <details key={pregunta.id} className='faq-inicio-item'>
              <summary>{pregunta.pregunta}</summary>

              <p className='faq-inicio-respuesta'>
                {pregunta.respuesta}
              </p>
            </details>
          ))}
        </div>
      </section>
      <ul className='inicio-compra' aria-label='Opciones de pago y entrega'>
        <li>
          <div className='inicio-compra-icono'>
            <img src='/imagenes/webpay.png' alt='' loading='lazy' />
          </div>
          <strong>Pago con Webpay</strong>
          <span>Tarjetas de Débito y Crédito</span>
        </li>

        <li>
          <div className='inicio-compra-icono'>
            <img src='/imagenes/envio.png' alt='' loading='lazy' />
          </div>
          <strong>Envío a Domicilio</strong>
          <span>Consulta el Costo Según tu Comuna</span>
        </li>

        <li>
          <div className='inicio-compra-icono'>
            <img src='/imagenes/retiro.png' alt='' loading='lazy' />
          </div>
          <strong>Retiro en Tienda</strong>
          <span>Retira tu Pedido en Arica</span>
        </li>
      </ul>
    </section>
  );
};