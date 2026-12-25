/* ==========================================================================
   RS Transporte y Logística — comportamiento de la página
   Se carga como módulo (type="module"): no deja variables globales
   y se ejecuta cuando el HTML ya está listo.
   ========================================================================== */

// ---------- Configuración ----------
// Número de WhatsApp en formato internacional, sin "+".
// Si cambia, actualizalo también en index.html (enlaces wa.me y tel:): ver README.md.
const WHATSAPP = "5493434431008";
const MENSAJE_INICIAL = "Hola RS Transporte, quiero hacer una consulta.";
const MAIL = ["planetazanni", "gmail.com"].join("@"); // separado para que no lo lean robots de spam

// ---------- Preferencias del visitante ----------
const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ahorroDeDatos = Boolean(navigator.connection?.saveData);

// ---------- Utilidades ----------
const $ = (selector, contexto = document) => contexto.querySelector(selector);
const $$ = (selector, contexto = document) => [...contexto.querySelectorAll(selector)];
const urlWhatsApp = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

/** Descarga una imagen que tiene su dirección guardada en data-src / data-srcset. */
function cargarImagen(img) {
  if (!img?.dataset.src) return;
  if (img.dataset.srcset) img.srcset = img.dataset.srcset;
  img.src = img.dataset.src;
  delete img.dataset.src;
  delete img.dataset.srcset;
}

/** Ejecuta `alAparecer` una sola vez, cuando el elemento se acerca a la pantalla. */
function cuandoAparezca(elemento, alAparecer, opciones = {}) {
  const observador = new IntersectionObserver((entradas) => {
    if (entradas.some((e) => e.isIntersecting)) {
      observador.disconnect();
      alAparecer();
    }
  }, opciones);
  observador.observe(elemento);
}


/* ==========================================================================
   Datos de contacto
   ========================================================================== */

function iniciarContacto() {
  for (const enlace of $$(".js-wa")) {
    enlace.href = urlWhatsApp(MENSAJE_INICIAL);
    enlace.target = "_blank";
    enlace.rel = "noopener";
  }
  for (const enlace of $$(".js-mail")) enlace.href = `mailto:${MAIL}`;
  for (const texto of $$(".js-mail-txt")) texto.textContent = MAIL;
  const anio = $("#anio");
  if (anio) anio.textContent = new Date().getFullYear();
}


/* ==========================================================================
   Pausa general de animaciones (WCAG 2.2.2)
   Frena las fotos de portada, la franja, el logo, el pulso del mapa
   y el video de fondo de Servicios. Recuerda la elección del visitante.
   ========================================================================== */

function crearPausaGeneral() {
  const boton = $("#pausa");
  const oyentes = [];
  let pausado = false;
  try { pausado = localStorage.getItem("rs-pausa") === "1"; } catch { /* almacenamiento no disponible */ }

  const aplicar = () => {
    document.documentElement.classList.toggle("pausado", pausado);
    boton?.setAttribute("aria-pressed", String(pausado));
    oyentes.forEach((oyente) => oyente(pausado));
  };

  boton?.addEventListener("click", () => {
    pausado = !pausado;
    try { localStorage.setItem("rs-pausa", pausado ? "1" : "0"); } catch { /* idem */ }
    aplicar();
  });
  aplicar();

  return {
    get activa() { return pausado; },
    alCambiar(oyente) { oyentes.push(oyente); },
  };
}


/* ==========================================================================
   Portada: fotos que pasan solas
   Cada foto se descarga recién antes de mostrarse. Con "reducir movimiento"
   o ahorro de datos queda fija la primera.
   ========================================================================== */

function iniciarPortada(pausa) {
  const fotos = $$("#slider img");
  if (fotos.length < 2 || menosMovimiento || ahorroDeDatos) return;

  const DURACION = 5000;
  const estaLista = (img) => img.complete && img.naturalWidth > 0;
  let actual = 0;
  let temporizador;

  const mostrar = (indice) => {
    fotos[actual].classList.remove("activa");
    fotos[actual].setAttribute("aria-hidden", "true");
    actual = indice;
    fotos[actual].classList.add("activa");
    fotos[actual].removeAttribute("aria-hidden");
    cargarImagen(fotos[(actual + 1) % fotos.length]); // dejamos lista la próxima
  };

  const siguiente = () => {
    const proxima = (actual + 1) % fotos.length;
    if (!estaLista(fotos[proxima])) {
      cargarImagen(fotos[proxima]);
      temporizador = setTimeout(siguiente, 800); // todavía se está descargando
      return;
    }
    mostrar(proxima);
    programar();
  };

  const programar = () => {
    clearTimeout(temporizador);
    if (!document.hidden && !pausa.activa) temporizador = setTimeout(siguiente, DURACION);
  };

  const empezar = () => setTimeout(() => { cargarImagen(fotos[1]); programar(); }, 300);
  if (document.readyState === "complete") empezar();
  else addEventListener("load", empezar, { once: true });

  document.addEventListener("visibilitychange", programar);
  pausa.alCambiar(programar);
}


/* ==========================================================================
   Números que cuentan de 0 al valor final
   Solo visual: el lector de pantalla lee el texto oculto con el valor final.
   ========================================================================== */

function iniciarContadores() {
  if (menosMovimiento) return;
  const DURACION = 1400;
  const animar = (numero) => {
    const hasta = Number(numero.dataset.hasta);
    const inicio = performance.now();
    const paso = (ahora) => {
      const avance = Math.min(1, (ahora - inicio) / DURACION);
      numero.textContent = Math.round(hasta * (1 - (1 - avance) ** 3));
      if (avance < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  for (const numero of $$(".cuenta")) {
    numero.textContent = "0";
    cuandoAparezca(numero, () => animar(numero), { threshold: 0.6 });
  }
}


/* ==========================================================================
   Carrusel de la flota
   Flechas, teclado (← →) y deslizar con el dedo. Las fotos ocultas quedan
   inactivas (inert) y cada cambio se anuncia a los lectores de pantalla.
   ========================================================================== */

function iniciarFlota() {
  const visor = $("#fl-visor");
  if (!visor) return;
  const fotos = $$(".fl-slide", visor);
  const numero = $("#fl-num");
  const estado = $("#fl-estado");
  let actual = 0;

  const ir = (indice, anunciar = true) => {
    fotos[actual].classList.remove("activa");
    fotos[actual].inert = true;
    actual = (indice + fotos.length) % fotos.length;
    const foto = fotos[actual];
    cargarImagen($("img", foto));
    cargarImagen($("img", fotos[(actual + 1) % fotos.length]));
    foto.classList.add("activa");
    foto.inert = false;
    if (numero) numero.textContent = actual + 1;
    if (estado && anunciar) estado.textContent = `Foto ${actual + 1} de ${fotos.length}: ${$("img", foto).alt}`;
  };

  cuandoAparezca(visor, () => cargarImagen($("img", fotos[1])), { rootMargin: "300px" });
  $(".fl-prev", visor).addEventListener("click", () => ir(actual - 1));
  $(".fl-next", visor).addEventListener("click", () => ir(actual + 1));
  visor.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); ir(actual + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); ir(actual - 1); }
  });

  // Deslizar con el dedo o el mouse
  let inicioX = null;
  visor.addEventListener("pointerdown", (e) => { if (!e.target.closest(".fl-btn")) inicioX = e.clientX; });
  visor.addEventListener("pointerup", (e) => {
    if (inicioX === null) return;
    const distancia = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(distancia) > 40) ir(distancia < 0 ? actual + 1 : actual - 1);
  });
  visor.addEventListener("pointercancel", () => { inicioX = null; });
}


/* ==========================================================================
   Mapa de cobertura
   Dibuja las rutas al aparecer y filtra por región. Los destinos de la región
   elegida se muestran también en texto, leyéndolos del propio mapa.
   ========================================================================== */

function iniciarCobertura(pausa) {
  const seccion = $("#cobertura");
  if (!seccion) return;
  const mapa = $(".mapa-svg", seccion);
  const botones = $$(".cob-filtros button", seccion);
  const destinos = $("#cob-destinos", seccion);

  // Largo de cada ruta para la animación de dibujo
  $$(".ruta", mapa).forEach((ruta, i) => {
    ruta.style.setProperty("--len", Math.ceil(ruta.getTotalLength()));
    ruta.style.setProperty("--i", i);
  });
  if (menosMovimiento || pausa.activa) seccion.classList.add("dibujar");
  else cuandoAparezca(seccion, () => seccion.classList.add("dibujar"), { threshold: 0.25 });
  if (menosMovimiento) $$(".ruta", mapa).forEach((ruta) => { ruta.style.strokeDashoffset = 0; });

  // Ciudades por región, tomadas de los puntos del mapa (una sola fuente de datos)
  const ciudades = {};
  for (const punto of $$(".dest", mapa)) {
    (ciudades[punto.dataset.r] ??= []).push($("title", punto).textContent);
  }
  const enumerar = (nombres) => new Intl.ListFormat("es", { type: "conjunction" }).format(nombres);
  const textoInicial = destinos.textContent;

  const mostrarDestinos = (boton) => {
    const region = boton.dataset.r;
    if (region === "todas") { destinos.textContent = textoInicial; return; }
    const titulo = document.createElement("b");
    titulo.textContent = `${boton.textContent}:`;
    destinos.replaceChildren(titulo, ` ${enumerar(ciudades[region] ?? [])}.`);
  };

  for (const boton of botones) {
    boton.addEventListener("click", () => {
      const region = boton.dataset.r;
      botones.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      mapa.classList.toggle("filtrado", region !== "todas");
      $$("[data-r]", mapa).forEach((el) => el.classList.toggle("sel", el.dataset.r === region));
      mostrarDestinos(boton);
    });
  }
}


/* ==========================================================================
   Videos
   Se descargan recién al acercarse a la pantalla.
   - Fondo de Servicios: decorativo, lo frena la pausa general.
   - Video de la empresa: tiene su propio botón de pausa (y se pausa tocándolo).
   ========================================================================== */

function cargarPoster(video) {
  if (!video.dataset.poster) return;
  video.poster = video.dataset.poster;
  delete video.dataset.poster;
}

function cargarVideo(video) {
  cargarPoster(video);
  const fuentes = $$("source[data-src]", video);
  if (!fuentes.length) return;
  fuentes.forEach((fuente) => { fuente.src = fuente.dataset.src; fuente.removeAttribute("data-src"); });
  video.load();
}

function iniciarVideoFondo(pausa) {
  const video = $(".js-video-fondo");
  if (!video) return;
  let visible = false;
  const puedeReproducir = () => visible && !pausa.activa && !menosMovimiento && !ahorroDeDatos;
  const actualizar = () => {
    if (puedeReproducir()) { cargarVideo(video); video.play().catch(() => {}); }
    else video.pause();
  };
  new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    if (visible && (menosMovimiento || ahorroDeDatos)) cargarPoster(video); // queda la foto fija
    actualizar();
  }, { rootMargin: "200px 0px", threshold: 0.15 }).observe(video);
  pausa.alCambiar(actualizar);
}

function iniciarVideoEmpresa() {
  const video = $("#emp-video");
  const boton = $("#vid-btn");
  if (!video || !boton) return;
  video.muted = true;
  let visible = false;
  let pausadoPorUsuario = menosMovimiento; // con "reducir movimiento" no arranca solo

  const actualizar = () => {
    boton.setAttribute("aria-pressed", String(pausadoPorUsuario));
    if (visible && !pausadoPorUsuario) { cargarVideo(video); video.play().catch(() => {}); }
    else video.pause();
  };
  const alternar = () => { pausadoPorUsuario = !pausadoPorUsuario; actualizar(); };

  new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    if (visible) cargarPoster(video);
    actualizar();
  }, { rootMargin: "200px 0px", threshold: 0.15 }).observe(video);
  boton.addEventListener("click", alternar);
  video.addEventListener("click", alternar);
  actualizar();
}


/* ==========================================================================
   Encabezado y menú de celular
   ========================================================================== */

function iniciarEncabezado() {
  const encabezado = $("#header");
  const alDesplazar = () => encabezado.classList.toggle("solido", scrollY > 40);
  addEventListener("scroll", alDesplazar, { passive: true });
  alDesplazar();
}

function iniciarMenu() {
  const boton = $("#burger");
  const menu = $("#menu");
  if (!boton || !menu) return;
  const estaAbierto = () => menu.classList.contains("abierto");
  const abrir = (si) => {
    menu.classList.toggle("abierto", si);
    boton.setAttribute("aria-expanded", String(si));
    boton.setAttribute("aria-label", si ? "Cerrar menú" : "Abrir menú");
  };

  boton.addEventListener("click", () => abrir(!estaAbierto()));
  $$("a", menu).forEach((enlace) => enlace.addEventListener("click", () => abrir(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && estaAbierto()) { abrir(false); boton.focus(); }
  });
  document.addEventListener("click", (e) => {
    if (estaAbierto() && !menu.contains(e.target) && !boton.contains(e.target)) abrir(false);
  });
}


/* ==========================================================================
   Botones flotantes
   WhatsApp y "volver arriba" se esconden en la portada y en Contacto,
   que ya tienen sus propios botones, para no tapar contenido.
   ========================================================================== */

function iniciarFlotantes() {
  const whatsapp = $("#wa-flot");
  const arriba = $("#arriba");
  const portada = $(".hero");
  const contacto = $("#contacto");
  const zonasVisibles = new Set();

  const actualizar = () => {
    whatsapp?.classList.toggle("oculto", zonasVisibles.size > 0);
    arriba?.classList.toggle("ver", scrollY > innerHeight * 1.2);
    arriba?.classList.toggle("oculto", zonasVisibles.has(contacto));
  };
  const vigilar = (zona, margen) => {
    if (!zona) return;
    new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) zonasVisibles.add(zona); else zonasVisibles.delete(zona);
      actualizar();
    }, { rootMargin: margen }).observe(zona);
  };

  vigilar(portada, "-25% 0px -25% 0px");
  vigilar(contacto, "0px 0px -20% 0px");
  addEventListener("scroll", actualizar, { passive: true });
  arriba?.addEventListener("click", () => scrollTo({ top: 0, behavior: menosMovimiento ? "auto" : "smooth" }));
}


/* ==========================================================================
   Mapa de Google: se carga solo al acercarse al pie, para no frenar la portada.
   Con ahorro de datos activado queda el botón "Ver mapa".
   ========================================================================== */

function iniciarMapaGoogle() {
  const caja = $("#mapa-embed");
  const boton = $("#mapa-btn");
  if (!caja || !boton) return;
  const mostrar = () => {
    const iframe = document.createElement("iframe");
    iframe.src = caja.dataset.src;
    iframe.title = "Mapa: RS Transporte, Av. Zanni 2650, Paraná, Entre Ríos";
    iframe.referrerPolicy = "no-referrer-when-downgrade";
    iframe.allowFullscreen = true;
    boton.replaceWith(iframe);
    return iframe;
  };
  if (ahorroDeDatos) boton.addEventListener("click", () => mostrar().focus());
  else cuandoAparezca(caja, mostrar, { rootMargin: "300px" });
}


/* ==========================================================================
   Aparición de bloques al hacer scroll
   ========================================================================== */

function iniciarApariciones() {
  const observador = new IntersectionObserver((entradas) => {
    for (const entrada of entradas) {
      if (!entrada.isIntersecting) continue;
      entrada.target.classList.add("vis");
      observador.unobserve(entrada.target);
    }
  }, { threshold: 0.12 });
  $$(".rev").forEach((el) => observador.observe(el));
}


/* ==========================================================================
   Formulario de cotización → WhatsApp
   El HTML marca los campos obligatorios (required) como respaldo; acá se
   valida con mensajes propios, accesibles y en castellano.
   ========================================================================== */

function iniciarFormulario() {
  const form = $("#form");
  if (!form) return;
  form.noValidate = true;

  const campo = (id) => $(`#${id}`, form);
  const fecha = campo("fecha");
  const aviso = $("#toast");
  let temporizadorAviso;

  // No se pueden elegir fechas pasadas
  const hoy = new Date();
  const dosDigitos = (n) => String(n).padStart(2, "0");
  fecha.min = `${hoy.getFullYear()}-${dosDigitos(hoy.getMonth() + 1)}-${dosDigitos(hoy.getDate())}`;

  const OBLIGATORIOS = {
    nombre: "Ingresá tu nombre",
    origen: "Indicá el origen",
    destino: "Indicá el destino",
    tipo: "Elegí el tipo de carga",
    cant: "Indicá una cantidad aproximada",
  };

  const marcarError = (el, mensaje) => {
    $(`#err-${el.id}`, form).textContent = mensaje;
    if (mensaje) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  };

  const validar = () => {
    const errores = [];
    for (const [id, mensaje] of Object.entries(OBLIGATORIOS)) {
      const el = campo(id);
      const falta = !el.value.trim();
      marcarError(el, falta ? mensaje : "");
      if (falta) errores.push(el);
    }
    const tel = campo("tel");
    const telIncompleto = tel.value.trim() !== "" && tel.value.replace(/\D/g, "").length < 8;
    marcarError(tel, telIncompleto ? "Revisá el teléfono: parece incompleto" : "");
    if (telIncompleto) errores.push(tel);

    const fechaPasada = fecha.value !== "" && fecha.value < fecha.min;
    marcarError(fecha, fechaPasada ? "Elegí una fecha de hoy en adelante" : "");
    if (fechaPasada) errores.push(fecha);
    return errores;
  };

  const armarMensaje = (datos) => {
    const lineas = [
      `• Nombre: ${datos.nombre}`,
      datos.tel && `• Teléfono: ${datos.tel}`,
      `• Origen: ${datos.origen}`,
      `• Destino: ${datos.destino}`,
      `• Tipo de carga: ${datos.tipo}`,
      `• Cantidad: ${datos.cant}`,
      datos.fecha && `• Fecha estimada: ${datos.fecha.split("-").reverse().join("/")}`,
      `• Frecuencia: ${datos.frec}`,
      datos.msj && `• Detalle: ${datos.msj}`,
    ].filter(Boolean); // quita los campos opcionales vacíos
    return `Hola RS Transporte! Quiero pedir una cotización.\n\n${lineas.join("\n")}`;
  };

  // El texto del aviso se vuelve a insertar al mostrarlo: así los lectores de pantalla lo anuncian
  const textoAviso = $("div", aviso);
  const contenidoAviso = [...textoAviso.childNodes];
  const mostrarAviso = () => {
    aviso.classList.add("ver");
    textoAviso.replaceChildren();
    requestAnimationFrame(() => textoAviso.replaceChildren(...contenidoAviso));
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => aviso.classList.remove("ver"), 7000);
  };
  $(".toast-x", aviso)?.addEventListener("click", () => aviso.classList.remove("ver"));

  // Al corregir un campo, se borra su error
  $$("input, select", form).forEach((el) => el.addEventListener("input", () => {
    if (el.hasAttribute("aria-invalid")) marcarError(el, "");
  }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const errores = validar();
    if (errores.length) { errores[0].focus(); return; }

    const url = urlWhatsApp(armarMensaje(Object.fromEntries(new FormData(form))));
    const ventana = window.open(url, "_blank");
    if (ventana) mostrarAviso();
    else location.href = url; // el navegador bloqueó la ventana nueva: abrimos WhatsApp en esta pestaña
  });
}


/* ==========================================================================
   Inicio
   ========================================================================== */

const pausa = crearPausaGeneral();
iniciarContacto();
iniciarEncabezado();
iniciarMenu();
iniciarPortada(pausa);
iniciarContadores();
iniciarFlota();
iniciarCobertura(pausa);
iniciarVideoFondo(pausa);
iniciarVideoEmpresa();
iniciarFlotantes();
iniciarMapaGoogle();
iniciarApariciones();
iniciarFormulario();
