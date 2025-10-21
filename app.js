
/* app.js - upgraded PowerFuel single-page demo
   - Uses client-side products array
   - Cart persisted in localStorage
   - Search & filter enabled
*/

const PRODUCTS = [
  { id:'whey-001', title:'Premium Whey (2kg)', price:39.99, category:'protein', image:'https://images.unsplash.com/photo-1593456556456-3b0f5b3d8c8f?q=80&w=800&auto=format&fit=crop', short:'Whey concentrate & isolate blend — 25g protein per scoop.', long:'Rich in BCAAs. Third-party tested.' },
  { id:'creatine-001', title:'Creatine Monohydrate (300g)', price:12.49, category:'creatine', image:'https://images.unsplash.com/photo-1585131242568-0a6b5f8d1f1d?q=80&w=800&auto=format&fit=crop', short:'Micronized creatine for strength.', long:'5g per serving. Mixes easily.' },
  { id:'pre-001', title:'Pre-Workout Ignite (300g)', price:24.99, category:'preworkout', image:'https://images.unsplash.com/photo-1605902711622-cfb43c44367e?q=80&w=800&auto=format&fit=crop', short:'Caffeine + citrulline blend.', long:'Use 20-30 minutes before training.' },
  { id:'vitc-001', title:'Vitamin C 1000mg (120 tabs)', price:8.95, category:'vitamins', image:'https://images.unsplash.com/photo-1582719478250-2a1d9f51b9b8?q=80&w=800&auto=format&fit=crop', short:'Immune support and antioxidant.', long:'1 tablet daily.' },
  { id:'omega-001', title:'Omega-3 Fish Oil (120 caps)', price:14.50, category:'omega', image:'https://images.unsplash.com/photo-1556228453-2b9b6e7b4e1b?q=80&w=800&auto=format&fit=crop', short:'EPA & DHA for heart & joints.', long:'Triple-distilled fish oil.' }
];

// Utils
const qs = s => document.querySelector(s);
const qsa = s => Array.from(document.querySelectorAll(s));
const formatPrice = n => '£' + n.toFixed(2);
const CART_KEY = 'pf_pro_cart_v1';

// Elements
const productGrid = qs('#product-grid');
const searchInput = qs('#search');
const filterSelect = qs('#filter-category');
const cartButton = qs('#cart-button');

// Modal variables
let modal, modalTitle, modalDesc, modalImage, modalPrice, modalQty, addToCartBtn, modalClose;
let cartDrawerEl, cartItemsEl, cartCountEl, cartTotalEl, closeCartBtn, checkoutBtn;

// Init
let cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}');

function saveCart(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartUI(); }
function updateCartUI(){
  cartCountEl = qs('#cart-count');
  cartItemsEl = qs('#cart-items');
  cartTotalEl = qs('#cart-total');
  cartCountEl.textContent = Object.values(cart).reduce((s,i)=>s+i.qty,0);
  const items = Object.values(cart);
  cartItemsEl.innerHTML = '';
  if(items.length === 0){
    cartItemsEl.innerHTML = '<p class="small-muted">Your cart is empty.</p>';
    cartTotalEl.textContent = formatPrice(0);
    return;
  }
  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
      <div style="display:flex;gap:.6rem;align-items:center">
        <img src="${item.image}" alt="${escapeHtml(item.title)}" style="width:64px;height:64px;object-fit:cover;border-radius:8px"/>
        <div style="flex:1">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${formatPrice(item.price * item.qty)}</span>
          </div>
          <div style="display:flex;gap:.5rem;align-items:center;margin-top:.4rem">
            <label>Qty <input type="number" min="1" value="${item.qty}" data-id="${item.id}" style="width:64px"/></label>
            <button data-remove="${item.id}" class="btn ghost">Remove</button>
          </div>
        </div>
      </div>
    `;
    cartItemsEl.appendChild(div);
  });
  cartTotalEl.textContent = formatPrice(items.reduce((s,i)=>s+i.price*i.qty,0));

  qsa('input[data-id]').forEach(inp => inp.addEventListener('change', e => {
    const id = e.target.getAttribute('data-id'); let v = parseInt(e.target.value,10)||1; if(v<1) v=1; cart[id].qty = v; saveCart();
  }));
  qsa('[data-remove]').forEach(btn => btn.addEventListener('click', e => {
    const id = btn.getAttribute('data-remove'); delete cart[id]; saveCart();
  }));
}

// Render products based on filter and search
function renderProducts(){
  const q = (searchInput.value || '').toLowerCase().trim();
  const cat = filterSelect.value;
  const filtered = PRODUCTS.filter(p => {
    if(cat !== 'all' && p.category !== cat) return false;
    if(q && !(p.title.toLowerCase().includes(q) || p.short.toLowerCase().includes(q))) return false;
    return true;
  });
  productGrid.innerHTML = '';
  filtered.forEach(p => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <img src="${p.image}" alt="${escapeHtml(p.title)}"/>
      <div>
        <div class="title">${escapeHtml(p.title)}</div>
        <p class="small-muted">${escapeHtml(p.short)}</p>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="price">${formatPrice(p.price)}</div>
          <div class="actions">
            <button class="btn view" data-id="${p.id}">View</button>
            <button class="btn ghost add" data-id="${p.id}">Add</button>
          </div>
        </div>
      </div>
    `;
    productGrid.appendChild(card);
  });
  qsa('.card .view').forEach(b => b.addEventListener('click', e => openProductModal(b.dataset.id)));
  qsa('.card .add').forEach(b => b.addEventListener('click', e => { addToCart(b.dataset.id,1); openCart(); }));
}

// Modal functions
function setupModal(){
  modal = qs('#product-modal');
  modalTitle = qs('#modal-title');
  modalDesc = qs('#modal-desc');
  modalImage = qs('#modal-image');
  modalPrice = qs('#modal-price');
  modalQty = qs('#modal-qty');
  addToCartBtn = qs('#add-to-cart');
  modalClose = qs('#modal-close');
  modalClose.addEventListener('click', closeModal);
  addToCartBtn.addEventListener('click', ()=>{
    const id = addToCartBtn.dataset.id; const qty = parseInt(modalQty.value,10)||1; addToCart(id,qty); closeModal(); openCart();
  });
}

function openProductModal(id){
  const p = PRODUCTS.find(x=>x.id===id); if(!p) return;
  modalTitle.textContent = p.title;
  modalDesc.textContent = p.long;
  modalImage.src = p.image;
  modalImage.alt = p.title;
  modalPrice.textContent = formatPrice(p.price);
  modalQty.value = 1;
  addToCartBtn.dataset.id = p.id;
  modal.setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
}
function closeModal(){ modal.setAttribute('aria-hidden','true'); document.body.style.overflow = ''; }

// Cart drawer and checkout
function setupCart(){
  cartDrawerEl = qs('#cart-drawer');
  cartItemsEl = qs('#cart-items');
  closeCartBtn = qs('#close-cart');
  checkoutBtn = qs('#checkout-button');
  cartCountEl = qs('#cart-count');
  cartTotalEl = qs('#cart-total');
  closeCartBtn.addEventListener('click', closeCart);
  checkoutBtn.addEventListener('click', ()=> {
    alert('Checkout demo: this site does not process payments. Integrate Stripe/PayPal to accept payments.');
  });
  qs('#checkout-form').addEventListener('submit', e => {
    e.preventDefault();
    const items = Object.values(cart);
    if(items.length === 0){ alert('Your cart is empty'); return; }
    const order = { id:'ORD'+Date.now(), created:new Date().toISOString(), items, total:items.reduce((s,i)=>s+i.price*i.qty,0) };
    console.log('Simulated order', order);
    alert('Order placed! Order ID: ' + order.id + ' (demo)');
    for(const k of Object.keys(cart)) delete cart[k]; saveCart();
    closeCart();
  });
}

function openCart(){ qs('#cart-drawer').setAttribute('aria-hidden','false'); updateCartUI(); }
function closeCart(){ qs('#cart-drawer').setAttribute('aria-hidden','true'); }

function addToCart(id, qty=1){
  const p = PRODUCTS.find(x=>x.id===id); if(!p) return;
  if(cart[id]) cart[id].qty += qty; else cart[id] = { id:p.id, title:p.title, price:p.price, image:p.image, qty };
  saveCart();
}

function escapeHtml(s){ return (s+'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// Events
document.addEventListener('DOMContentLoaded', ()=>{
  setupModal(); setupCart();
  renderProducts(); updateCartUI();
  qs('#year').textContent = new Date().getFullYear();
  searchInput.addEventListener('input', renderProducts);
  filterSelect.addEventListener('change', renderProducts);
  qs('#newsletter-form').addEventListener('submit', e=>{ e.preventDefault(); alert('Thanks — subscribed! (demo)'); e.target.reset(); });
  qs('#cart-button').addEventListener('click', openCart);
});
