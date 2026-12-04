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
  const cargar = v => { v.querySelectorAll("source[data-src]").forEach(s => { s.src = s.dataset.src; s.removeAttribute("data-src"); }); v.load(); };
  const videos = document.querySelectorAll(".js-video-fondo, .js-video-auto");
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
      if (v.querySelector("source[data-src]")) {
        if (v.classList.contains("js-video-fondo") && (reducir || ahorro)) return; // queda la foto fija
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

// Carrusel de la flota: flechas y arrastre con el mouse
(() => {
  const c = document.getElementById("fl-carrusel");
  if (!c) return;
  const paso = () => (c.querySelector(".fl-slide")?.offsetWidth || 600) + 20;
  document.querySelectorAll(".fl-btn").forEach(b => b.addEventListener("click", () => {
    const dir = +b.dataset.dir, fin = c.scrollLeft + c.clientWidth >= c.scrollWidth - 5;
    if (dir > 0 && fin) c.scrollTo({ left: 0 }); else if (dir < 0 && c.scrollLeft < 5) c.scrollTo({ left: c.scrollWidth }); else c.scrollBy({ left: dir * paso() });
  }));
  c.addEventListener("keydown", e => { if (e.key === "ArrowRight") c.scrollBy({ left: paso() }); if (e.key === "ArrowLeft") c.scrollBy({ left: -paso() }); });
  let x0 = null, s0 = 0;
  c.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; x0 = e.clientX; s0 = c.scrollLeft; c.style.scrollSnapType = "none"; c.style.scrollBehavior = "auto"; c.style.cursor = "grabbing"; });
  addEventListener("pointermove", e => { if (x0 !== null) c.scrollLeft = s0 - (e.clientX - x0); });
  addEventListener("pointerup", () => { if (x0 === null) return; x0 = null; c.style.scrollSnapType = ""; c.style.scrollBehavior = ""; c.style.cursor = ""; });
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
});
