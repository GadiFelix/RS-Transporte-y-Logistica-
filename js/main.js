// ====== CONFIGURACIÓN: cambiá acá el número de WhatsApp (formato internacional sin +) ======
// Si lo cambiás, cambialo también en index.html (enlaces wa.me y tel:), que funcionan aunque no cargue este archivo.
const WHATSAPP = "5493434431008";
const MSJ_DEFAULT = "Hola RS Transporte, quiero hacer una consulta.";

const waUrl = (txt) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
document.querySelectorAll(".js-wa").forEach(a => { a.href = waUrl(MSJ_DEFAULT); a.target = "_blank"; a.rel = "noopener"; });
document.getElementById("anio").textContent = new Date().getFullYear();

const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ahorro = !!(navigator.connection && navigator.connection.saveData);
const raiz = document.documentElement;

// Botón de pausa: frena las fotos de portada, la franja amarilla, el logo y el video de fondo
const pausa = (() => {
  const btn = document.getElementById("pausa");
  const oyentes = [];
  let pausado = false;
  try { pausado = localStorage.getItem("rs-pausa") === "1"; } catch (e) {}
  const aplicar = () => {
    raiz.classList.toggle("pausado", pausado);
    if (btn) {
      btn.setAttribute("aria-pressed", pausado);
      btn.setAttribute("aria-label", pausado ? "Reanudar animaciones" : "Pausar animaciones");
    }
    oyentes.forEach(f => f(pausado));
  };
  btn?.addEventListener("click", () => {
    pausado = !pausado;
    try { localStorage.setItem("rs-pausa", pausado ? "1" : "0"); } catch (e) {}
    aplicar();
  });
  aplicar();
  return { get activa() { return pausado; }, alCambiar: f => oyentes.push(f) };
})();

// Fotos de la portada (pasan solas). Cada foto se descarga recién antes de mostrarse.
(() => {
  const slider = document.getElementById("slider");
  const imgs = [...slider.querySelectorAll("img")];
  if (imgs.length < 2 || reducir || ahorro) return; // queda la primera foto fija
  const DURACION = 5000;
  const cargar = im => { if (im.dataset.src) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; delete im.dataset.src; delete im.dataset.srcset; } };
  const lista = im => im.complete && im.naturalWidth > 0;
  let i = 0, timer = null;
  const siguiente = () => {
    const n = (i + 1) % imgs.length;
    if (!lista(imgs[n])) { cargar(imgs[n]); timer = setTimeout(siguiente, 800); return; } // todavía bajando: esperamos
    imgs[i].classList.remove("activa");
    i = n;
    imgs[i].classList.add("activa");
    cargar(imgs[(i + 1) % imgs.length]); // dejamos lista la próxima
    programar();
  };
  const programar = () => { clearTimeout(timer); if (!document.hidden && !pausa.activa) timer = setTimeout(siguiente, DURACION); };
  const empezar = () => setTimeout(() => { cargar(imgs[1]); programar(); }, 300);
  document.readyState === "complete" ? empezar() : addEventListener("load", empezar);
  document.addEventListener("visibilitychange", programar);
  pausa.alCambiar(programar);
})();

// Mail protegido contra robots de spam
(() => {
  const mail = ["planetazanni", "gmail.com"].join("@");
  document.querySelectorAll(".js-mail").forEach(a => a.href = "mailto:" + mail);
  document.querySelectorAll(".js-mail-txt").forEach(el => el.textContent = mail);
})();

// Mapa de cobertura: dibuja las rutas y filtra por región
(() => {
  const sec = document.getElementById("cobertura");
  if (!sec) return;
  const svg = sec.querySelector(".mapa-svg");
  sec.querySelectorAll(".ruta").forEach((r, i) => { r.style.setProperty("--len", Math.ceil(r.getTotalLength())); r.style.setProperty("--i", i); });
  if (reducir) sec.querySelectorAll(".ruta").forEach(r => r.style.strokeDashoffset = 0);
  else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { sec.classList.add("dibujar"); o.disconnect(); } }, { threshold: .25 }).observe(sec);
  const botones = sec.querySelectorAll(".cob-filtros button");
  botones.forEach(b => b.addEventListener("click", () => {
    botones.forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
    const r = b.dataset.r;
    svg.classList.toggle("filtrado", r !== "todas");
    svg.querySelectorAll("[data-r]").forEach(el => el.classList.toggle("sel", el.dataset.r === r));
  }));
  botones.forEach(x => x.setAttribute("aria-pressed", x.classList.contains("on")));
})();

// Videos: se cargan recién cuando están por aparecer en pantalla
(() => {
  const cargar = v => { if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; } v.querySelectorAll("source[data-src]").forEach(s => { s.src = s.dataset.src; s.removeAttribute("data-src"); }); v.load(); };
  const esFondo = v => v.classList.contains("js-video-fondo");
  const visibles = new Set();
  const videos = document.querySelectorAll(".js-video-fondo, .js-video-auto");
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
      visibles.add(v);
      if (v.querySelector("source[data-src]")) {
        if (esFondo(v) && (reducir || ahorro)) { if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; } return; } // queda la foto fija
        cargar(v);
      }
      if (!reducir && !(esFondo(v) && pausa.activa)) v.play().catch(() => {});
    } else {
      visibles.delete(v);
      if (!v.paused) v.pause();
    }
  }), { rootMargin: "200px 0px", threshold: .15 });
  videos.forEach(v => io.observe(v));
  // El botón de pausa también frena el video de fondo de Servicios
  pausa.alCambiar(p => document.querySelectorAll(".js-video-fondo").forEach(v => {
    if (p) v.pause();
    else if (visibles.has(v) && !reducir && !v.querySelector("source[data-src]")) v.play().catch(() => {});
  }));
  // el video vertical: sin sonido ni controles; con un toque se pausa o se reanuda
  document.querySelectorAll(".js-video-auto").forEach(v => {
    v.muted = true;
    v.addEventListener("click", () => {
      if (v.querySelector("source[data-src]")) cargar(v);
      v.paused ? v.play().catch(() => {}) : v.pause();
    });
  });
})();

// Fotos de la flota: una foto grande, con flechas y deslizando con el dedo
(() => {
  const v = document.getElementById("fl-visor");
  if (!v) return;
  const fotos = [...v.querySelectorAll(".fl-slide")];
  let i = 0;
  const cargar = f => { const im = f.querySelector("img"); if (im.dataset.src) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; delete im.dataset.src; delete im.dataset.srcset; } };
  const ir = n => {
    fotos[i].classList.remove("activa");
    i = (n + fotos.length) % fotos.length;
    cargar(fotos[i]); cargar(fotos[(i + 1) % fotos.length]);
    fotos[i].classList.add("activa");
  };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { cargar(fotos[1]); o.disconnect(); } }, { rootMargin: "300px" }).observe(v);
  v.querySelector(".fl-prev").addEventListener("click", () => ir(i - 1));
  v.querySelector(".fl-next").addEventListener("click", () => ir(i + 1));
  v.tabIndex = 0;
  v.addEventListener("keydown", e => { if (e.key === "ArrowRight") ir(i + 1); if (e.key === "ArrowLeft") ir(i - 1); });
  let x0 = null;
  v.addEventListener("pointerdown", e => { if (!e.target.closest(".fl-btn")) x0 = e.clientX; });
  v.addEventListener("pointerup", e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) ir(d < 0 ? i + 1 : i - 1); });
  v.addEventListener("pointercancel", () => x0 = null);
})();

// Números que cuentan (de 0 al valor) cuando aparecen en pantalla
(() => {
  const nums = document.querySelectorAll(".cuenta");
  if (!nums.length || reducir) return;
  nums.forEach(n => n.textContent = "0");
  const animar = n => {
    const hasta = +n.dataset.hasta, dur = 1400, t0 = performance.now();
    const paso = t => { const p = Math.min(1, (t - t0) / dur); n.textContent = Math.round(hasta * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { animar(e.target); io.unobserve(e.target); } }), { threshold: .6 });
  nums.forEach(n => io.observe(n));
})();

// Botón "volver arriba" y botón flotante de WhatsApp
(() => {
  const arriba = document.getElementById("arriba");
  const wa = document.getElementById("wa-flot");
  arriba?.addEventListener("click", () => scrollTo({ top: 0, behavior: reducir ? "auto" : "smooth" }));
  // En la portada y en Contacto ya hay botones de WhatsApp: ahí se esconden los flotantes para no tapar contenido
  const zonas = [document.querySelector(".hero"), document.getElementById("contacto")].filter(Boolean);
  const enZona = new Set();
  const actualizar = () => {
    const contacto = enZona.has(document.getElementById("contacto"));
    wa?.classList.toggle("oculto", enZona.size > 0);
    arriba?.classList.toggle("ver", scrollY > innerHeight * 1.2);
    arriba?.classList.toggle("oculto", contacto);
  };
  new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? enZona.add(e.target) : enZona.delete(e.target)); actualizar(); }, { rootMargin: "-25% 0px -25% 0px" }).observe(zonas[0]);
  if (zonas[1]) new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? enZona.add(e.target) : enZona.delete(e.target)); actualizar(); }, { rootMargin: "0px 0px -20% 0px" }).observe(zonas[1]);
  addEventListener("scroll", actualizar, { passive: true });
})();

// Mapa de Google: se carga recién cuando lo piden (ahorra más de 1 MB al abrir la página)
(() => {
  const caja = document.getElementById("mapa-embed"), btn = document.getElementById("mapa-btn");
  if (!caja || !btn) return;
  btn.addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = caja.dataset.src;
    f.title = "Mapa: RS Transporte, Av. Zanni 2650, Paraná, Entre Ríos";
    f.referrerPolicy = "no-referrer-when-downgrade";
    f.allowFullscreen = true;
    btn.replaceWith(f);
    f.focus();
  });
})();

// Header sólido al hacer scroll
const header = document.getElementById("header");
const onScroll = () => header.classList.toggle("solido", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// Menú celular: se abre con el botón y se cierra con Escape, tocando afuera o eligiendo una opción
(() => {
  const burger = document.getElementById("burger"), menu = document.getElementById("menu");
  const abrir = si => {
    menu.classList.toggle("abierto", si);
    burger.setAttribute("aria-expanded", si);
    burger.setAttribute("aria-label", si ? "Cerrar menú" : "Abrir menú");
  };
  burger.addEventListener("click", () => abrir(!menu.classList.contains("abierto")));
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => abrir(false)));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { abrir(false); burger.focus(); }
  });
  document.addEventListener("click", e => {
    if (menu.classList.contains("abierto") && !menu.contains(e.target) && !burger.contains(e.target)) abrir(false);
  });
})();

// Animación de aparición
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("vis"); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll(".rev").forEach(el => io.observe(el));

// Aviso que aparece al enviar el formulario
let avisoTimer;
function mostrarAviso() {
  const t = document.getElementById("toast");
  if (!t) return;
  t.classList.add("ver");
  clearTimeout(avisoTimer); avisoTimer = setTimeout(() => t.classList.remove("ver"), 7000);
}
document.querySelector(".toast-x")?.addEventListener("click", () => document.getElementById("toast").classList.remove("ver"));

// Formulario → WhatsApp
const form = document.getElementById("form");
const fecha = document.getElementById("fecha");
if (fecha) { // no deja elegir fechas pasadas
  const hoy = new Date();
  fecha.min = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
}
const marcarError = (el, msg) => {
  const err = document.getElementById("err-" + el.id) || el.parentElement.querySelector(".error");
  err.textContent = msg;
  if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
};
// Al corregir un campo, se borra su error
form.querySelectorAll("input, select").forEach(el => el.addEventListener("input", () => { if (el.getAttribute("aria-invalid")) marcarError(el, ""); }));

form.addEventListener("submit", e => {
  e.preventDefault();
  const req = { nombre: "Ingresá tu nombre", origen: "Indicá el origen", destino: "Indicá el destino", tipo: "Elegí el tipo de carga", cant: "Indicá una cantidad aproximada" };
  let primero = null;
  for (const [id, msg] of Object.entries(req)) {
    const el = document.getElementById(id);
    const vacio = !el.value.trim();
    marcarError(el, vacio ? msg : "");
    if (vacio && !primero) primero = el;
  }
  // Teléfono: opcional, pero si lo escriben tiene que tener al menos 8 números
  const tel = document.getElementById("tel");
  const telMal = tel.value.trim() && tel.value.replace(/\D/g, "").length < 8;
  marcarError(tel, telMal ? "Revisá el teléfono: parece incompleto" : "");
  if (telMal && !primero) primero = tel;
  // Fecha: no puede ser pasada
  const fechaMal = fecha.value && fecha.min && fecha.value < fecha.min;
  marcarError(fecha, fechaMal ? "Elegí una fecha de hoy en adelante" : "");
  if (fechaMal && !primero) primero = fecha;
  if (primero) { primero.focus(); return; }

  const f = Object.fromEntries(new FormData(form));
  const texto = `Hola RS Transporte! Quiero pedir una cotización.\n\n• Nombre: ${f.nombre}` + (f.tel ? `\n• Teléfono: ${f.tel}` : "") + `\n• Origen: ${f.origen}\n• Destino: ${f.destino}\n• Tipo de carga: ${f.tipo}\n• Cantidad: ${f.cant}` + (f.fecha ? `\n• Fecha estimada: ${f.fecha.split("-").reverse().join("/")}` : "") + `\n• Frecuencia: ${f.frec}` + (f.msj ? `\n• Detalle: ${f.msj}` : "");
  const url = waUrl(texto);
  const ventana = window.open(url, "_blank");
  if (ventana) mostrarAviso();
  else location.href = url; // si el navegador bloqueó la ventana nueva, abrimos WhatsApp en esta misma pestaña
});
