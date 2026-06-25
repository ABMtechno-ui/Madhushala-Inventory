// Madhushala POS — shared data + state helpers

window.STORE = { name: "Madhushala Wines", location: "MG Road · Pune", user: "Rajesh", gstin: "27AAAAA0000A1Z5" };

window.PRODUCTS = JSON.parse(localStorage.getItem("ms_products") || "null") || [
  { id:"p1",  name:"Ballantine's 12 Years Blended Scotch Whisky", brand:"Ballantine's", size:"750 ml", category:"Whisky", barcode:"8901234500001", price:8775, stock:200 },
  { id:"p2",  name:"Black Dog Triple Gold Reserve",               brand:"Black Dog",    size:"750 ml", category:"Whisky", barcode:"8901234500002", price:2450, stock:84  },
  { id:"p3",  name:"Officer's Choice",                            brand:"Officer's",    size:"750 ml", category:"Whisky", barcode:"8901234500003", price:620,  stock:312 },
  { id:"p4",  name:"Blenders Pride Reserve Collection",           brand:"Blenders Pride", size:"750 ml", category:"Whisky", barcode:"8901234500004", price:1450, stock:145 },
  { id:"p5",  name:"Jack Daniel's Old No. 7",                     brand:"Jack Daniel's", size:"750 ml", category:"Whisky", barcode:"8901234500005", price:3250, stock:56  },
  { id:"p6",  name:"Bacardi Carta Blanca White Rum",              brand:"Bacardi",      size:"750 ml", category:"Rum",    barcode:"8901234500006", price:1180, stock:92  },
  { id:"p7",  name:"Old Monk 7 Year Rum",                         brand:"Old Monk",     size:"750 ml", category:"Rum",    barcode:"8901234500007", price:540,  stock:220 },
  { id:"p8",  name:"Smirnoff No. 21 Vodka",                       brand:"Smirnoff",     size:"750 ml", category:"Vodka",  barcode:"8901234500008", price:1050, stock:130 },
  { id:"p9",  name:"Absolut Vodka",                               brand:"Absolut",      size:"750 ml", category:"Vodka",  barcode:"8901234500009", price:2100, stock:64  },
  { id:"p10", name:"Bombay Sapphire Gin",                         brand:"Bombay",       size:"750 ml", category:"Gin",    barcode:"8901234500010", price:2450, stock:38  },
  { id:"p11", name:"Sula Rasa Shiraz",                            brand:"Sula",         size:"750 ml", category:"Wine",   barcode:"8901234500011", price:1150, stock:47  },
  { id:"p12", name:"Jacob's Creek Chardonnay",                    brand:"Jacob's Creek",size:"750 ml", category:"Wine",   barcode:"8901234500012", price:1390, stock:22  },
  { id:"p13", name:"Kingfisher Ultra",                            brand:"Kingfisher",   size:"650 ml", category:"Beer",   barcode:"8901234500013", price:180,  stock:0   },
  { id:"p14", name:"Heineken Lager",                              brand:"Heineken",     size:"500 ml", category:"Beer",   barcode:"8901234500014", price:220,  stock:410 },
  { id:"p15", name:"Hennessy VS Cognac",                          brand:"Hennessy",     size:"700 ml", category:"Cognac", barcode:"8901234500015", price:6450, stock:12  }
];

window.saveProducts = function(){ localStorage.setItem("ms_products", JSON.stringify(window.PRODUCTS)); };

window.fmt = function(n){
  n = Number(n)||0;
  return "₹" + n.toLocaleString("en-IN",{maximumFractionDigits:0});
};
window.fmtN = function(n){
  n = Number(n)||0;
  return n.toLocaleString("en-IN",{maximumFractionDigits:0});
};

window.getProduct = function(id){ return window.PRODUCTS.find(p => p.id === id); };

const SKEY = { cart:"ms_cart", pay:"ms_pay", today:"ms_today", invoice:"ms_last_invoice", invoices:"ms_invoices", invSeq:"ms_inv_seq", expenses:"ms_expenses_today" };

/* ---------- Cart line model: {id, name, size, rate, opening, closing, saleQty, amount} ---------- */
window.getCart = function(){ try{ return JSON.parse(sessionStorage.getItem(SKEY.cart)) || []; }catch(e){ return []; } };
window.setCart = function(c){ sessionStorage.setItem(SKEY.cart, JSON.stringify(c)); };
window.clearCart = function(){
  sessionStorage.removeItem(SKEY.cart);
  sessionStorage.removeItem(SKEY.pay);
  sessionStorage.removeItem(SKEY.expenses);
};
window.cartCount = function(){ return window.getCart().length; };
window.cartUnits = function(){ return window.getCart().reduce((s,i)=>s+i.saleQty,0); };
window.cartTotal = function(){ return window.getCart().reduce((s,i)=>s+i.amount,0); };

window.upsertCartLine = function(line){
  const cart = window.getCart();
  const i = cart.findIndex(x => x.id === line.id);
  if(i>=0) cart[i] = line; else cart.push(line);
  window.setCart(cart);
};
window.removeCartLine = function(id){
  window.setCart(window.getCart().filter(x => x.id !== id));
};

/* ---------- Payments ---------- */
window.getPayments = function(){
  try{ return JSON.parse(sessionStorage.getItem(SKEY.pay)) || {cash:0,upi:0,card:0,credit:0}; }
  catch(e){ return {cash:0,upi:0,card:0,credit:0}; }
};
window.setPayments = function(p){ sessionStorage.setItem(SKEY.pay, JSON.stringify(p)); };

/* ---------- Expenses (current sale draft) ---------- */
window.getDraftExpenses = function(){ try{ return JSON.parse(sessionStorage.getItem(SKEY.expenses)) || []; }catch(e){ return []; } };
window.setDraftExpenses = function(e){ sessionStorage.setItem(SKEY.expenses, JSON.stringify(e)); };
window.draftExpenseTotal = function(){ return window.getDraftExpenses().reduce((s,e)=>s+e.amount,0); };

/* ---------- Today totals ---------- */
function blankToday(){
  return { date:new Date().toDateString(), sales:0, bills:0, cash:0, upi:0, card:0, credit:0, expenses:0, cashInHand:0 };
}
window.getToday = function(){
  try{
    const t = JSON.parse(localStorage.getItem(SKEY.today));
    if(!t || t.date !== new Date().toDateString()) return blankToday();
    return { ...blankToday(), ...t };
  }catch(e){ return blankToday(); }
};
window.saveToday = function(t){ localStorage.setItem(SKEY.today, JSON.stringify(t)); };

/* ---------- Invoices ---------- */
window.nextInvoiceNo = function(){
  const year = new Date().getFullYear();
  const seqRaw = localStorage.getItem(SKEY.invSeq);
  let seq = { year, n: 0 };
  try { const p = JSON.parse(seqRaw); if(p && p.year === year) seq = p; } catch(e){}
  seq.n += 1;
  localStorage.setItem(SKEY.invSeq, JSON.stringify(seq));
  return "INV-" + year + "-" + String(seq.n).padStart(6,"0");
};
window.getInvoices = function(){ try{ return JSON.parse(localStorage.getItem(SKEY.invoices)) || []; }catch(e){ return []; } };
window.saveInvoice = function(inv){
  localStorage.setItem(SKEY.invoice, JSON.stringify(inv));
  const list = window.getInvoices();
  list.unshift(inv);
  localStorage.setItem(SKEY.invoices, JSON.stringify(list.slice(0, 200)));
};
window.lastInvoice = function(){ try{ return JSON.parse(localStorage.getItem(SKEY.invoice)); }catch(e){ return null; } };

/* Post sale: deduct stock, bump today, save invoice, clear draft */
window.postSale = function(){
  const cart = window.getCart();
  const pay = window.getPayments();
  const exps = window.getDraftExpenses();
  const expTotal = exps.reduce((s,e)=>s+e.amount,0);
  const total = window.cartTotal();
  const no = window.nextInvoiceNo();
  // deduct stock
  cart.forEach(line => {
    const p = window.getProduct(line.id);
    if(p) p.stock = Math.max(0, p.stock - line.saleQty);
  });
  window.saveProducts();
  // bump today
  const t = window.getToday();
  t.sales += total; t.bills += 1;
  t.cash += pay.cash||0; t.upi += pay.upi||0; t.card += pay.card||0; t.credit += pay.credit||0;
  t.expenses += expTotal;
  t.cashInHand = (t.cashInHand||0) + (pay.cash||0) - expTotal;
  window.saveToday(t);
  // invoice
  const inv = { no, at: Date.now(), items: cart, payments: pay, expenses: exps, expenseTotal: expTotal, total };
  window.saveInvoice(inv);
  window.clearCart();
  return inv;
};

/* ---------- Stock summary ---------- */
window.stockSummary = function(){
  const products = window.PRODUCTS.length;
  let units = 0, low = 0, out = 0;
  window.PRODUCTS.forEach(p => {
    units += p.stock;
    if(p.stock === 0) out++;
    else if(p.stock < 30) low++;
  });
  return { products, units, low, out };
};

/* ---------- Toast ---------- */
window.toast = function(msg){
  let t = document.querySelector(".toast");
  if(!t){ t = document.createElement("div"); t.className="toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(window.__toastT);
  window.__toastT = setTimeout(()=>t.classList.remove("show"), 1600);
};

/* ---------- Animated counter ---------- */
window.animateCount = function(el, to, opts){
  opts = opts || {};
  const dur = opts.duration || 800;
  const prefix = opts.prefix || "";
  const start = performance.now();
  const from = 0;
  function step(now){
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const v = Math.round(from + (to - from) * eased);
    el.textContent = prefix + v.toLocaleString("en-IN");
    if(t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
};

/* ---------- Icons ---------- */
window.ICON = {
  cart:    `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 4h2l2.5 11h11L21 7H6"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg>`,
  chart:   `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>`,
  box:     `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10"/></svg>`,
  bottle:  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 2h4v3l1.5 2c.6.8 1 1.8 1 2.8V20a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V9.8c0-1 .4-2 1-2.8L10 5V2z"/><path d="M8.5 12h7"/></svg>`,
  dots:    `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>`,
  plus:    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>`,
  bolt:    `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  back:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 5l-7 7 7 7M8 12h13"/></svg>`,
  search:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></svg>`,
  barcode: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5v14M6 5v14M9 5v10M12 5v14M15 5v10M18 5v14M21 5v14"/></svg>`,
  chev:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6l6 6-6 6"/></svg>`,
  chevDown:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 9l6 6 6-6"/></svg>`,
  cash:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="20" height="12"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  upi:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 3l5 9-5 9M13 3l5 9-5 9"/></svg>`,
  card:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14"/><path d="M2 10h20M6 15h4"/></svg>`,
  credit:  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 8v8M8 12h8"/><circle cx="12" cy="12" r="9"/></svg>`,
  print:   `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>`,
  pdf:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6v20h12V6zM14 2v4h4"/></svg>`,
  chat:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5h18v12H7l-4 4z"/></svg>`,
  save:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3h11l3 3v15H5zM8 3v6h8V3M8 14h8v7H8z"/></svg>`,
  check:   `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  bell:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 8a6 6 0 0 1 12 0v5l2 3H4l2-3V8zM10 19a2 2 0 0 0 4 0"/></svg>`,
  user:    `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/></svg>`,
  receipt: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3h14v18l-2-1.5L15 21l-2-1.5L11 21l-2-1.5L7 21l-2-1.5V3z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
  history: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>`,
  settings:`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.5-2.4.9a7 7 0 0 0-2-1.2l-.4-2.5h-4l-.4 2.5a7 7 0 0 0-2 1.2l-2.4-.9-2 3.5 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.5 2.4-.9c.6.5 1.3.9 2 1.2l.4 2.5h4l.4-2.5a7 7 0 0 0 2-1.2l2.4.9 2-3.5-2-1.5c.1-.4.1-.8.1-1.2z"/></svg>`,
  expense: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  trash:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg>`,
  edit:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4l10-10-4-4L4 16v4z"/></svg>`,
  close:   `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg>`
};

window.todayStr = function(){
  const d = new Date();
  return d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
};
