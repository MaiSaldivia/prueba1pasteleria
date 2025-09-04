/* ======= Helpers comunes ======= */
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => [...ctx.querySelectorAll(sel)];

function money(v){ return "$" + v.toLocaleString("es-CL"); }

// LocalStorage
const LS = {
  get(key, def){ try{ return JSON.parse(localStorage.getItem(key)) ?? def; }catch{ return def; } },
  set(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
};

// Carrito
function getCart(){ return LS.get("cart", []); }
function saveCart(cart){ LS.set("cart", cart); updateCartBadge(); }
function addToCart(id, qty=1){
  const cart = getCart();
  const i = cart.findIndex(x=>x.id===id);
  if(i>=0) cart[i].qty += qty; else cart.push({id, qty});
  saveCart(cart);
}
function removeFromCart(id){
  let cart = getCart().filter(x=>x.id!==id);
  saveCart(cart);
}
function cartTotals(){
  const cart = getCart();
  let items = cart.map(it=>{
    const p = PRODUCTS.find(p=>p.id===it.id);
    return {...p, qty: it.qty, subtotal: p.precio*it.qty};
  });
  const total = items.reduce((s,x)=>s+x.subtotal,0);
  return {items,total};
}
function updateCartBadge(){
  const el = document.getElementById("cartCount");
  if(el){ el.textContent = String(getCart().reduce((s,x)=>s+x.qty,0)); }
}
updateCartBadge();

/* ======= Renders por página ======= */
// Listado de productos
function renderProducts(){
  const grid = $(".products__grid");
  if(!grid) return;
  grid.innerHTML = PRODUCTS.map(p=>`
    <article class="card">
      <div class="card__img" aria-hidden="true"></div>
      <a class="card__title" href="producto.html?id=${p.id}">${p.nombre}</a>
      <p class="card__attr">${p.attr}</p>
      <p class="card__price">${money(p.precio)}</p>
      <button class="btn btn--ghost" data-id="${p.id}">Añadir</button>
    </article>
  `).join("");

  grid.addEventListener("click", e=>{
    const btn = e.target.closest("button[data-id]");
    if(!btn) return;
    addToCart(btn.dataset.id, 1);
  });
}

// Detalle producto
function renderProductDetail(){
  const cont = $("#productDetail");
  if(!cont) return;
  const id = new URLSearchParams(location.search).get("id");
  const p = PRODUCTS.find(x=>x.id===id) || PRODUCTS[0];
  cont.innerHTML = `
    <div class="card">
      <div class="card__img" style="height:260px"></div>
      <h2>${p.nombre}</h2>
      <p class="card__attr">${p.categoria} · ${p.attr}</p>
      <p class="card__price">${money(p.precio)}</p>
      <button class="btn btn--primary" id="btnAdd">Añadir al carrito</button>
    </div>`;
  $("#btnAdd").onclick = ()=> addToCart(p.id,1);
}

// Carrito
function renderCart(){
  const wrap = $("#cartPage");
  if(!wrap) return;
  const {items,total} = cartTotals();
  const list = items.map(it=>`
    <div class="cart-item">
      <div class="cart-thumb"></div>
      <div>
        <strong>${it.nombre}</strong><br>
        <small>${it.categoria} • ${it.attr}</small>
      </div>
      <div>x${it.qty}</div>
      <div>${money(it.subtotal)}</div>
      <button class="btn btn--ghost" data-remove="${it.id}">Quitar</button>
    </div>
  `).join("") || "<p>Tu carrito está vacío.</p>";

  wrap.innerHTML = `
    <div class="cart-grid">
      <div>${list}</div>
      <aside class="summary">
        <h3>Resumen</h3>
        <p>Total: <strong>${money(total)}</strong></p>
        <a class="btn btn--primary" href="productos.html">Seguir comprando</a>
      </aside>
    </div>`;

  wrap.addEventListener("click", e=>{
    const id = e.target.dataset.remove;
    if(id){ removeFromCart(id); renderCart(); }
  });
}

/* ======= Validaciones ======= */
// dominios permitidos
const EMAIL_OK = /@(?:duocuc\.cl|profesor\.duoc\.cl|gmail\.com)$/i;
// run chileno simple (mod 11)
function cleanRun(run){ return (run||"").toUpperCase().replace(/[^0-9K]/g,""); }
function validRun(run){
  run = cleanRun(run);
  if(run.length < 7 || run.length > 9) return false;
  const body = run.slice(0,-1), dv = run.at(-1);
  let sum=0, mult=2;
  for(let i=body.length-1;i>=0;i--){
    sum += parseInt(body[i],10)*mult;
    mult = mult===7 ? 2 : mult+1;
  }
  const res = 11 - (sum % 11);
  const dvCalc = res===11?'0':(res===10?'K':String(res));
  return dvCalc===dv;
}

// Mensajes de error helper
function setErr(el,msg){ const help = el.nextElementSibling; if(help) help.textContent = msg||""; }

/* Registro / Nuevo usuario (comparten reglas) */
function bindUserForm(form){
  if(!form) return;
  const run = $("#run",form), nombre=$("#nombre",form), apellidos=$("#apellidos",form),
        correo=$("#correo",form), direccion=$("#direccion",form),
        fecha=$("#fnac",form), tipo=$("#tipo",form),
        region=$("#region",form), comuna=$("#comuna",form);

  // Regiones/comunas dinámicas
  if(region && comuna){
    region.innerHTML = `<option value="">Seleccione</option>`+
      Object.keys(REGIONES).map(r=>`<option>${r}</option>`).join("");
    region.addEventListener("change", ()=>{
      const list = REGIONES[region.value]||[];
      comuna.innerHTML = `<option value="">Seleccione</option>`+
        list.map(c=>`<option>${c}</option>`).join("");
    });
  }

  form.addEventListener("submit", (e)=>{
    e.preventDefault();
    let ok = true;

    // RUN
    if(run && !validRun(run.value)){ setErr(run,"RUN inválido (sin puntos ni guion)"); ok=false; } else setErr(run,"");
    // Nombres
    if(!nombre.value || nombre.value.length>50){ setErr(nombre,"Requerido (máx 50)"); ok=false; } else setErr(nombre,"");
    if(!apellidos.value || apellidos.value.length>100){ setErr(apellidos,"Requerido (máx 100)"); ok=false; } else setErr(apellidos,"");
    // Correo
    if(!correo.value || correo.value.length>100 || !EMAIL_OK.test(correo.value)){ setErr(correo,"Correo permitido: @duocuc.cl, @profesor.duoc.cl, @gmail.com (máx 100)"); ok=false; } else setErr(correo,"");
    // Dirección
    if(direccion && (!direccion.value || direccion.value.length>300)){ setErr(direccion,"Requerida (máx 300)"); ok=false; } else if(direccion) setErr(direccion,"");
    // Tipo
    if(tipo && !tipo.value){ setErr(tipo,"Seleccione un tipo"); ok=false; } else if(tipo) setErr(tipo,"");
    // Región/Comuna
    if(region && !region.value){ setErr(region,"Seleccione región"); ok=false; } else if(region) setErr(region,"");
    if(comuna && !comuna.value){ setErr(comuna,"Seleccione comuna"); ok=false; } else if(comuna) setErr(comuna,"");

    if(ok){ alert("Formulario OK (demo). Guarda en LocalStorage o envía a backend."); form.reset(); }
  });
}

/* Login */
function bindLoginForm(){
  const form = $("#loginForm");
  if(!form) return;
  const correo=$("#loginEmail"), pass=$("#loginPass");
  form.addEventListener("submit",(e)=>{
    e.preventDefault(); let ok=true;
    if(!correo.value || correo.value.length>100 || !EMAIL_OK.test(correo.value)){ setErr(correo,"Correo permitido y máx 100."); ok=false; } else setErr(correo,"");
    if(!pass.value || pass.value.length<4 || pass.value.length>10){ setErr(pass,"Contraseña 4 a 10 caracteres."); ok=false; } else setErr(pass,"");
    if(ok){ alert("Login válido (demo)."); form.reset(); }
  });
}

/* Contacto */
function bindContactForm(){
  const form = $("#contactForm");
  if(!form) return;
  const nombre=$("#cNombre"), correo=$("#cCorreo"), msg=$("#cMsg");
  form.addEventListener("submit",(e)=>{
    e.preventDefault(); let ok=true;
    if(!nombre.value || nombre.value.length>100){ setErr(nombre,"Requerido (máx 100)"); ok=false; } else setErr(nombre,"");
    if(correo.value && (correo.value.length>100 || !EMAIL_OK.test(correo.value))){ setErr(correo,"Dominio permitido y máx 100"); ok=false; } else setErr(correo,"");
    if(!msg.value || msg.value.length>500){ setErr(msg,"Requerido (máx 500)"); ok=false; } else setErr(msg,"");
    if(ok){ alert("Mensaje enviado (demo)."); form.reset(); }
  });
}

/* Newsletter del footer (si existe) */
(function(){
  const form = $("#newsletterForm");
  if(!form) return;
  const email = $("#email"), help=$("#emailHelp");
  form.addEventListener("submit",(e)=>{
    e.preventDefault();
    if(!EMAIL_OK.test(email.value)){ help.textContent="Correo permitido: duocuc, profesor.duoc, gmail"; return; }
    help.textContent = "¡Gracias por suscribirte!";
    form.reset();
  });
})();

/* ======= Bootstrap según página ======= */
document.addEventListener("DOMContentLoaded", ()=>{
  renderProducts();         // productos.html
  renderProductDetail();    // producto.html
  renderCart();             // carrito.html
  bindLoginForm();          // login.html
  bindContactForm();        // contacto.html
  bindUserForm($("#registroForm"));           // registro.html
  bindUserForm($("#adminUserForm"));          // admin/usuario-nuevo.html
});
