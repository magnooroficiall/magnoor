/* ===== CONFIGURACIÓN: edita solo estas líneas ===== */
const WHATSAPP = "523328118998";   // Con código de país y solo dígitos (sin +, espacios ni guiones)
const CORREO = "";     // Tu correo de contacto
const API_BASE = "https://magnoor-api.perritopapoysoyyo.workers.dev";   // URL de tu Worker, sin / al final
/* Catálogo: titulo, descripcion, texto de la muestra e imagen (opcional) */
const PRODUCTOS = [
  {titulo:"Cartas de cumpleaños", descripcion:"Un mensaje alegre con nombre y dedicatoria.", muestra:"", imagen:"assets/images/cumpleanos.jpg"},
  {titulo:"Cartas de amor", descripcion:"Tus palabras en un diseño delicado.", muestra:"", imagen:"assets/images/amor.jpg"},
  {titulo:"Invitaciones", descripcion:"Para XV años, bodas y otros eventos.", muestra:"", imagen:"assets/images/invitacion.jpg"},
  {titulo:"Felicitaciones", descripcion:"Para celebrar logros y ocasiones especiales.", muestra:"", imagen:"assets/images/felicitacion.jpg"},
  {titulo:"Diseños decorativos", descripcion:"Hojas con frases para imprimir y enmarcar.", muestra:"", imagen:"assets/images/decorativa.jpg"},
  {titulo:"Documentos personalizados", descripcion:"Planeadores y formatos a tu medida.", muestra:"", imagen:"assets/images/documento.jpg"},
  {titulo:"Diseños especiales", descripcion:"Etiquetas y otros encargos imprimibles.", muestra:"", imagen:"assets/images/especial.jpg"}
];
/* ===== FUNCIONAMIENTO ===== */
const rejilla = document.getElementById("productos");
PRODUCTOS.forEach(p => {
  const visual = p.imagen
    ? `<a href="${p.imagen}" target="_blank" title="Ver en grande"><img src="${p.imagen}" alt="Muestra de ${p.titulo}" loading="lazy"></a>`
    : `<span class="hoja" aria-hidden="true">${p.muestra}</span>`;
  rejilla.insertAdjacentHTML("beforeend",
    `<article class="producto"><div class="muestra">${visual}</div><div>
     <h3>${p.titulo}</h3><p>${p.descripcion}</p>
     <a class="boton claro" href="#" data-wa="Hola MAGNOOR, me interesa: ${p.titulo}.">Consultar por WhatsApp</a></div></article>`);
});

// Enlaces de WhatsApp con mensaje preparado
const aviso = document.getElementById("aviso");
document.querySelectorAll("[data-wa]").forEach(a => {
  if (WHATSAPP) {
    a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(a.dataset.wa)}`;
    a.target = "_blank"; a.rel = "noopener";
  } else {
    a.addEventListener("click", e => {
      e.preventDefault();
      aviso.textContent = "El número de WhatsApp aún no está disponible.";
      setTimeout(() => aviso.textContent = "", 3500);
    });
  }
});
if (CORREO) document.getElementById("correo").innerHTML = `<a href="mailto:${CORREO}">${CORREO}</a>`;

// Menú móvil
const boton = document.getElementById("menu-boton"), menu = document.getElementById("menu");
const abrir = v => { menu.classList.toggle("abierto", v); boton.setAttribute("aria-expanded", v); };
boton.addEventListener("click", () => abrir(!menu.classList.contains("abierto")));
menu.addEventListener("click", e => { if (e.target.tagName === "A") abrir(false); });

// Aparición al desplazarse
if ("IntersectionObserver" in window) {
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.remove("oculto"); obs.unobserve(e.target); }
  }));
  document.querySelectorAll(".producto, .pasos li, #sobre").forEach(el => {
    el.classList.add("revelar", "oculto"); obs.observe(el);
  });
}

// ===== Registro, visitas y Panel Maestro =====
const $ = id => document.getElementById(id);
let token = "";  // Solo en memoria: al recargar la página se pierde la sesión

async function api(ruta, datos, metodo = "POST") {
  if (!API_BASE) throw new Error("Esta función aún no está disponible.");
  const r = await fetch(API_BASE + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: metodo === "POST" ? JSON.stringify(datos || {}) : undefined
  }).catch(() => { throw new Error("No se pudo conectar. Inténtalo de nuevo."); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "Ocurrió un error."), { status: r.status });
  return j;
}

// Visita: identificador anónimo por navegador (un conteo por carga de página)
try {
  let id = localStorage.getItem("magnoor_visitante");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("magnoor_visitante", id); }
  api("/visit", { id }).catch(() => {});
} catch (e) {}

$("form-registro").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector("button");
  const nombre = f.nombre.value.trim();
  b.disabled = true; $("bienvenida").textContent = "Guardando…";
  try {
    await api("/register", { nombre, correo: f.correo.value });
    $("bienvenida").textContent = `¡Te damos la bienvenida a MAGNOOR, ${nombre}! ✨`;
    f.reset();
  } catch (err) { $("bienvenida").textContent = err.message; }
  b.disabled = false;
});

function mostrarAcceso(mensaje = "") {
  token = "";
  $("datos").hidden = true; $("form-admin").hidden = false;
  $("recientes").replaceChildren(); $("panel-aviso").textContent = mensaje;
}
async function cargar() {
  $("panel-aviso").textContent = "Cargando…";
  try {
    const d = await api("/stats", null, "GET");
    $("n-visitantes").textContent = d.visitantes;
    $("n-visitas").textContent = d.visitas;
    $("n-usuarios").textContent = d.usuarios;
    $("recientes").replaceChildren(...d.recientes.map(u => {
      const li = document.createElement("li");
      li.textContent = `${u.nombre} · ${u.correo} · ${new Date(u.creado.replace(" ", "T") + "Z").toLocaleString("es-MX")}`;
      return li;
    }));
    $("form-admin").hidden = true; $("datos").hidden = false; $("panel-aviso").textContent = "";
  } catch (err) {
    if (err.status === 401) mostrarAcceso(err.message);
    else $("panel-aviso").textContent = err.message;
  }
}
$("acceso").addEventListener("click", () => $("panel").showModal());
$("cerrar").addEventListener("click", () => $("panel").close());
$("form-admin").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    token = (await api("/login", { password: e.target.password.value })).token;
    e.target.reset();
    await cargar();
  } catch (err) { $("panel-aviso").textContent = err.message; }
});
$("actualizar").addEventListener("click", cargar);
$("salir").addEventListener("click", async () => {
  try { await api("/logout"); mostrarAcceso("Sesión cerrada."); }
  catch (err) {
    if (err.status === 401) mostrarAcceso("Sesión cerrada.");
    else $("panel-aviso").textContent = "No se pudo cerrar la sesión. Inténtalo de nuevo.";
  }
});
