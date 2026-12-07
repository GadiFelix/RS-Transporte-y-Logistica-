// ====== CONFIGURACIÓN: cambiá acá el número de WhatsApp (formato internacional sin +) ======
const WHATSAPP = "5493434431008";
const MSJ_DEFAULT = "Hola RS Transporte, quiero hacer una consulta.";

const waUrl = (txt) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
document.querySelectorAll(".js-wa").forEach(a => { a.href = waUrl(MSJ_DEFAULT); a.target = "_blank"; a.rel = "noopener"; });
document.getElementById("anio").textContent = new Date().getFullYear();

// Video de fotos en la portada (pasan solas, sin controles)
(() => {
  const slider = document.getElementById("slider");
  const imgs = [...slider.querySelectorAll("img")];
  if (imgs.length < 2) return;
  const DURACION = 5000;
  // Las demás fotos se cargan recién cuando la página terminó de cargar
  const cargarResto = () => imgs.forEach(im => { if (im.dataset.src) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; delete im.dataset.src; } });
  document.readyState === "complete" ? setTimeout(cargarResto, 300) : addEventListener("load", () => setTimeout(cargarResto, 300));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // queda la primera foto fija
  let i = 0, timer = null;
  const siguiente = () => {
    imgs[i].classList.remove("activa");
    i = (i + 1) % imgs.length;
    imgs[i].classList.add("activa");
    programar();
  };
  const programar = () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(siguiente, DURACION); };
  document.addEventListener("visibilitychange", programar);
  programar();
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
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ahorro = navigator.connection && navigator.connection.saveData;
  const cargar = v => { if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; } v.querySelectorAll("source[data-src]").forEach(s => { s.src = s.dataset.src; s.removeAttribute("data-src"); }); v.load(); };
  const videos = document.querySelectorAll(".js-video-fondo, .js-video-auto");
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
      if (v.querySelector("source[data-src]")) {
        if (v.classList.contains("js-video-fondo") && (reducir || ahorro)) { if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; } return; } // queda la foto fija
        cargar(v);
      }
      if (!reducir) v.play().catch(() => {});
    } else if (!v.paused) v.pause();
  }), { rootMargin: "200px 0px", threshold: .15 });
  videos.forEach(v => io.observe(v));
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
  if (!nums.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  nums.forEach(n => n.textContent = "0");
  const animar = n => {
    const hasta = +n.dataset.hasta, dur = 1400, t0 = performance.now();
    const paso = t => { const p = Math.min(1, (t - t0) / dur); n.textContent = Math.round(hasta * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { animar(e.target); io.unobserve(e.target); } }), { threshold: .6 });
  nums.forEach(n => io.observe(n));
})();

// Botón "volver arriba"
(() => {
  const b = document.getElementById("arriba");
  if (!b) return;
  addEventListener("scroll", () => b.classList.toggle("ver", scrollY > innerHeight * 1.2), { passive: true });
  b.addEventListener("click", () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
})();

// Header sólido al hacer scroll
const header = document.getElementById("header");
const onScroll = () => header.classList.toggle("solido", scrollY > 40);
addEventListener("scroll", onScroll); onScroll();

// Menú celular
const burger = document.getElementById("burger"), menu = document.getElementById("menu");
burger.addEventListener("click", () => {
  const abierto = menu.classList.toggle("abierto");
  burger.setAttribute("aria-expanded", abierto);
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => menu.classList.remove("abierto")));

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
form.addEventListener("submit", e => {
  e.preventDefault();
  const req = { nombre: "Ingresá tu nombre", tel: "Ingresá un teléfono", origen: "Indicá el origen", destino: "Indicá el destino", tipo: "Elegí el tipo de carga", cant: "Indicá una cantidad aproximada" };
  let ok = true;
  for (const [id, msg] of Object.entries(req)) {
    const el = document.getElementById(id), err = el.parentElement.querySelector(".error");
    const vacio = !el.value.trim();
    err.textContent = vacio ? msg : "";
    if (vacio && ok) { el.focus(); ok = false; }
  }
  if (!ok) return;
  const f = Object.fromEntries(new FormData(form));
  const texto = `Hola RS Transporte! Quiero pedir una cotización.\n\n• Nombre: ${f.nombre}\n• Teléfono: ${f.tel}\n• Origen: ${f.origen}\n• Destino: ${f.destino}\n• Tipo de carga: ${f.tipo}\n• Cantidad: ${f.cant}` + (f.fecha ? `\n• Fecha estimada: ${f.fecha.split("-").reverse().join("/")}` : "") + `\n• Frecuencia: ${f.frec}` + (f.msj ? `\n• Detalle: ${f.msj}` : "");
  window.open(waUrl(texto), "_blank");
  mostrarAviso();
});
