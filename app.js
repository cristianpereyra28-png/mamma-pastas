/* ═══════════════════════════════════════════════
   MAMMA PASTAS – APP.JS
═══════════════════════════════════════════════ */

let menuData = null;
let viewActual = 'home';
let numeroContacto = '';

document.addEventListener('DOMContentLoaded', initApp);

async function initApp() {
  await fetchMenuData();
  if (!menuData) return;

  renderInformacionLocal();
  renderCategorias();
  setupNavigation();
  setupPopup();
}

// ── 1. CARGA DE DATOS ──
async function fetchMenuData() {
  try {
    const res = await fetch('data/menu.json');
    if (!res.ok) throw new Error("Error cargando menu.json");
    menuData = await res.json();
    numeroContacto = menuData.local.whatsapp;
    
    // Setear WP Float
    const wpUrl = `https://wa.me/${numeroContacto}?text=Hola%20Mamma%20Pastas!`;
    document.getElementById('wpp-float-global').href = wpUrl;
    
    // CARGAR CSV
    try {
      const csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSP1Uf4DjMOi4g5cqcXLfJa6kV_xpjKPhXec8oynmQmx9BG60FiFKbxaj5ZyiTzAaKcBvp28jzYrFfX/pub?gid=797279075&single=true&output=csv&t=' + new Date().getTime();
      const csvRes = await fetch(csvUrl);
      const csvText = await csvRes.text();
      const rows = parseCSV(csvText);
      
      // Limpiar productos hardcodeados
      menuData.categorias.forEach(c => c.productos = []);
      
      rows.forEach(r => {
        if (r.length < 3) return;
        const catStr = (r[1] || '').trim();
        const nombre = (r[2] || '').trim();
        const desc = (r[3] || '').trim();
        const pKg = (r[4] || '').trim();
        const pUn = (r[5] || '').trim();
        const notas = (r[6] || '').trim();
        let fotoRaw = (r[7] || '').trim();

        if (!nombre || nombre.toLowerCase() === '← completar' || nombre === 'Nombre del producto') return;
        if (catStr.toUpperCase() === nombre.toUpperCase()) return; 
        
        let catId = null;
        const n = catStr.toLowerCase();
        if (n.includes('frescas') || n.includes('crudas')) catId = 'pastas-crudas';
        else if (n.includes('cocinadas')) catId = 'pastas-cocinadas';
        else if (n.includes('minutas')) catId = 'minutas';
        else if (n.includes('empanadas') || n.includes('fatay')) catId = 'empanadas';
        else if (n.includes('tartas')) catId = 'tartas';
        else if (n.includes('pizza')) catId = 'pizzas';
        else if (n.includes('salsa') || n.includes('queso')) catId = 'salsas-y-quesos';
        else if (n.includes('postre') || n.includes('dulce') || n.includes('bebida')) catId = 'postres';
        
        if (!catId) return;

        let precioStr = "Consultar";
        if (pUn) precioStr = "$" + pUn;
        else if (pKg) precioStr = "$" + pKg + " (x kg)";
        
        let numPrecio = parseFloat((pUn || pKg).replace(/[^\d]/g, '')) || 0;
        let descFinal = desc;
        if (notas) descFinal += (descFinal ? " | " : "") + notas;
        
        let cObj = menuData.categorias.find(c => c.id === catId);
        if (cObj) {
          // Lógica Universal: si es ID lo convierte a URL, si es URL la usa directo
          let itemsArray = fotoRaw.split(/,\s*|\s+/).filter(u => u.trim() !== '');
          let fotosFinales = itemsArray.map(item => {
            const val = item.trim();
            if (val.startsWith('http')) return val; // Ya es URL completa
            // Intentar extraer ID si es un código o link parcial
            const idMatch = val.match(/[-\w]{25,}/);
            const id = idMatch ? idMatch[0] : val;
            return `https://drive.google.com/uc?export=view&id=${id}`;
          });
          
          cObj.productos.push({
            id: "csv-" + Math.random().toString(36).substr(2,9),
            nombre: nombre,
            descripcion: descFinal,
            precioLista: precioStr,
            precio: numPrecio,
            imagenes: fotosFinales,
            imagen: fotosFinales.length > 0 ? fotosFinales[0] : ""
          });
        }
      });
      // Dejar solo categorías que tienen productos
      menuData.categorias = menuData.categorias.filter(c => c.productos.length > 0);
    } catch(err) {
      console.warn("No se pudo cargar CSV, se usarán datos hardcodeados", err);
    }
  } catch (error) {
    console.error(error);
  }
}

function parseCSV(text) {
  const result = [];
  let row = [];
  let token = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i+1] === '"') {
        token += '"'; i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        token += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(token); token = '';
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && text[i+1] === '\n') i++;
        row.push(token); result.push(row);
        row = []; token = '';
      } else {
        token += char;
      }
    }
  }
  if (token !== '' || row.length > 0) {
    row.push(token); result.push(row);
  }
  return result;
}

// ── 2. RENDER DE INFORMACIÓN LOCAL ──
function renderInformacionLocal() {
  const data = menuData.local;
  document.getElementById('home-tagline').innerText = data.slogan;
  
  // Horarios
  const horContainer = document.getElementById('info-horarios');
  horContainer.innerHTML = data.horarios.map(h => `
    <div class="horario-row">
      <span class="horario-dia">${h.dias}</span>
      <span class="horario-horas">${h.horas}</span>
    </div>
  `).join('');

  // Botones de Contacto
  const grid = document.getElementById('info-contacto-grid');
  grid.innerHTML = `
    <a href="https://wa.me/${data.whatsapp}" class="btn-contacto" target="_blank">
      <div class="btn-ico ico-wpp">
        <svg fill="white" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.888-.788-1.489-1.761-1.663-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
      </div>
      <span class="btn-contacto-label">WhatsApp</span>
      <span class="btn-contacto-sub">Hacer pedido</span>
    </a>
    <a href="tel:${data.telefono.replace(/\s|[()]/g, '')}" class="btn-contacto">
      <div class="btn-ico ico-tel">
        <svg fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
      </div>
      <span class="btn-contacto-label">Teléfono</span>
      <span class="btn-contacto-sub">${data.telefono}</span>
    </a>
    <a href="https://instagram.com/${data.instagram}" class="btn-contacto" target="_blank">
      <div class="btn-ico ico-ig">
        <svg fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
      </div>
      <span class="btn-contacto-label">Instagram</span>
      <span class="btn-contacto-sub">@${data.instagram}</span>
    </a>
  `;

  // Tags Servicios
  const sContainer = document.getElementById('info-servicios');
  sContainer.innerHTML = data.servicios.map(s => `
    <span class="tag-serv">${s.emoji} ${s.nombre}</span>
  `).join('');
}

// ── 3. RENDER CATEGORÍAS EN HOME ──
function renderCategorias() {
  const container = document.getElementById('categorias-grid');
  container.innerHTML = menuData.categorias.map(c => `
    <div class="cat-card-wrapper">
      <div class="cat-card" onclick="interactuarCategoria(this, '${c.id}', event)">
        <div class="cat-card-bg" style="background-image: url('${c.imagen}');"></div>
        <div class="cat-card-overlay" style="background-color: transparent"></div>
        <div class="cat-card-content">
          <span class="cat-emoji">${c.emoji}</span>
          <h3 class="cat-nombre">${c.nombre}</h3>
          <p class="cat-cant">${c.productos.length} items</p>
        </div>
        <div class="cat-card-line"></div>
      </div>
    </div>
  `).join('');
}

// ── 4. LÓGICA DE DUAL-CLICK Y RENDER LISTA ──
const mainBody = document.getElementById('main-body');

function interactuarCategoria(tarjeta, catId, e) {
  // Evitar que el clic burbujee al document y lo cierre al instante
  e.stopPropagation();

  if (tarjeta.classList.contains('ampliada')) {
    // SEGUNDO CLIC: Deshacer ampliada, limpiar fondo y entrar a categoría
    cerrarTarjetas();
    abrirPestañaCategoria(catId);
  } else {
    // PRIMER CLIC:
    cerrarTarjetas(); // colapsa cualquiera antes abierta
    tarjeta.parentElement.classList.add('activa');
    tarjeta.classList.add('ampliada');
    mainBody.classList.add('has-ampliada'); // Fondo difuso general
  }
}

// Desampliar tarjetas al dar clic fuera (en el overlay o el resto de body)
document.addEventListener('click', (e) => {
  if (!e.target.closest('.cat-card.ampliada') && mainBody.classList.contains('has-ampliada')) {
    cerrarTarjetas();
  }
});

function cerrarTarjetas() {
  document.querySelectorAll('.cat-card-wrapper').forEach(t => t.classList.remove('activa'));
  document.querySelectorAll('.cat-card').forEach(t => t.classList.remove('ampliada'));
  mainBody.classList.remove('has-ampliada');
}

function abrirPestañaCategoria(catId) {
  const cat = menuData.categorias.find(c => c.id === catId);
  if (!cat) return;

  // Llenar datos cabecera
  document.getElementById('lista-hero-emoji').innerText = cat.emoji;
  document.getElementById('lista-hero-nombre').innerText = cat.nombre;
  document.getElementById('lista-hero-desc').innerText = cat.descripcion;
  
  const heroStyle = `linear-gradient(to bottom, ${cat.color}E6, var(--negro))`;
  document.getElementById('lista-hero').style.background = heroStyle;

  // Llenar productos
  const pContainer = document.getElementById('productos-list');
  pContainer.innerHTML = cat.productos.map(p => `
    <div class="prod-card" onclick="abrirProducto('${cat.id}', '${p.id}')">
      <div class="prod-thumb">
        ${p.imagen ? `<img src="${p.imagen}" referrerpolicy="no-referrer">` : cat.emoji}
      </div>
      <div class="prod-info">
        <h4 class="prod-nombre">${p.nombre}</h4>
        <p class="prod-desc">${p.descripcion}</p>
      </div>
      <div class="prod-precio">
        ${p.precioLista || `$${p.precio.toLocaleString('es-AR')}`}
        <svg class="prod-chevron"><path d="M9 18l6-6-6-6"/></svg>
      </div>
    </div>
  `).join('');

  cambiarVista('lista');
}

// ── 5. NAVEGACIÓN ENTRE VISTAS ──
function cambiarVista(vistaDestino) {
  const vHome = document.getElementById('view-home');
  const vLista = document.getElementById('view-lista');
  const vInfo = document.getElementById('view-info');

  [vHome, vLista, vInfo].forEach(v => {
    v.classList.add('hidden');
    v.classList.remove('exit');
  });

  document.getElementById(`view-${vistaDestino}`).classList.remove('hidden');
  viewActual = vistaDestino;

  // Actualizar Bottom Nav state
  document.getElementById('nav-btn-home').classList.toggle('active', vistaDestino !== 'info');
  document.getElementById('nav-btn-info').classList.toggle('active', vistaDestino === 'info');
  
  window.scrollTo(0,0);
}

function setupNavigation() {
  document.getElementById('nav-btn-home').onclick = () => cambiarVista('home');
  document.getElementById('nav-btn-info').onclick = () => cambiarVista('info');
  
  document.getElementById('btn-back-lista').onclick = () => cambiarVista('home');
  document.getElementById('btn-logo-lista').onclick = () => cambiarVista('home');
}

// ── 6. CÓDIGO DEL POPUP DE PRODUCTO ──
let prodActivo = null;

function abrirProducto(catId, prodId) {
  const cat = menuData.categorias.find(c => c.id === catId);
  const prod = cat.productos.find(p => p.id === prodId);
  if (!prod) return;
  
  prodActivo = { cat, prod };

  document.getElementById('popup-cat').innerHTML = `${cat.emoji} ${cat.nombre}`;
  document.getElementById('popup-nombre').innerText = prod.nombre;
  document.getElementById('popup-desc').innerText = prod.descripcion;
  document.getElementById('popup-precio').innerText = prod.precioLista || `$${prod.precio.toLocaleString('es-AR')}`;
  
  const galleryCont = document.getElementById('popup-gallery-container');
  const gallery = document.getElementById('popup-gallery');
  const dotsCont = document.getElementById('popup-dots');
  const emojiEl = document.getElementById('popup-emoji');
  
  // Soportar array de imagenes o una sola imagen
  let images = [];
  if (prod.imagenes && Array.isArray(prod.imagenes) && prod.imagenes.length > 0) {
    images = prod.imagenes;
  } else if (prod.imagen) {
    images = [prod.imagen];
  }
  
  if (images.length > 0) {
    galleryCont.style.display = 'block';
    emojiEl.style.display = 'none';
    
    gallery.innerHTML = images.map(img => `<img src="${img}" alt="${prod.nombre}" referrerpolicy="no-referrer">`).join('');
    
    if (images.length > 1) {
      dotsCont.innerHTML = images.map((_, i) => `<div class="popup-dot ${i === 0 ? 'active' : ''}"></div>`).join('');
      
      // Actualizar dots on scroll
      gallery.onscroll = () => {
        // Redondeamos para saber qué index de imagen está copando la pantalla
        const scrollIndex = Math.round(gallery.scrollLeft / gallery.clientWidth);
        const dots = dotsCont.querySelectorAll('.popup-dot');
        dots.forEach((dot, i) => {
          dot.classList.toggle('active', i === scrollIndex);
        });
      };
    } else {
      dotsCont.innerHTML = '';
      gallery.onscroll = null;
    }
    
    // Resetear scroll al abrir
    gallery.scrollLeft = 0;
  } else {
    galleryCont.style.display = 'none';
    emojiEl.style.display = 'flex';
    emojiEl.innerText = cat.emoji;
  }

  const wppText = encodeURIComponent(`Hola Mamma Pastas! Me gustaría pedir: ${prod.nombre} ($${prod.precio})`);
  document.getElementById('btn-wpp-popup').onclick = () => {
    window.open(`https://wa.me/${numeroContacto}?text=${wppText}`, '_blank');
  };

  document.getElementById('popup').classList.add('visible');
}

function setupPopup() {
  const bg = document.getElementById('popup');
  const btnClose = document.getElementById('btn-close-popup');
  
  btnClose.onclick = () => bg.classList.remove('visible');
  bg.onclick = (e) => {
    if (e.target === bg) bg.classList.remove('visible');
  };
}

// ── 7. LÓGICA DE INSTALACIÓN PWA ──
let promptInstalacion;
const pwaModal = document.getElementById('pwa-modal');
const btnInstalar = document.getElementById('btn-instalar-pwa');

window.addEventListener('beforeinstallprompt', (e) => {
  // Prevenir que Chrome muestre el prompt por defecto abajo
  e.preventDefault();
  promptInstalacion = e;

  // Solo mostrar la primera vez si no la cerró o instaló antes
  if (!localStorage.getItem('pwaPromptResuelto')) {
    setTimeout(() => {
      pwaModal.classList.add('active');
    }, 2500); // mostrar después de 2.5 segs de cargar la pág
  }
});

function cerrarPwaModal() {
  pwaModal.classList.remove('active');
  localStorage.setItem('pwaPromptResuelto', 'true');
}

if (btnInstalar) {
  btnInstalar.addEventListener('click', async () => {
    cerrarPwaModal();
    if (promptInstalacion) {
      promptInstalacion.prompt();
      const result = await promptInstalacion.userChoice;
      if (result.outcome === 'accepted') {
        console.log('Usuario aceptó instalar PWA');
        localStorage.setItem('pwaPromptResuelto', 'true');
      }
      promptInstalacion = null;
    } else {
      // Si no hay prompt (Safari o ya instalada), avisar cómo hacerlo manualmente si es necesario
      // O simplemente cerrar ya que mostramos la info
    }
  });
}

// Botón manual en sección "Nosotros"
const btnManualPWA = document.getElementById('btn-open-pwa-modal');
if (btnManualPWA) {
  btnManualPWA.onclick = () => {
    pwaModal.classList.add('active');
  };
}
