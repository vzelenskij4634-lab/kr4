const cartMode = location.pathname.endsWith('/order.html') && new URLSearchParams(location.search).has('cart');
function loadShop(key,fallback) {
  try { return JSON.parse(localStorage.getItem('otsyuda.'+key)) || fallback; } catch { return fallback; }
}
let cart = loadShop('cart',{});
let compared = loadShop('compare',[]);
function saveShop(key,value) {
  try {localStorage.setItem('otsyuda.'+key,JSON.stringify(value));} catch {}
  refreshShop();
}
function entries() {return products.filter(p=>p.available && cart[p.id]>0 && cart[p.id]<=99);}
function setQty(p,n) {
  if(n>0) cart[p.id]=Math.min(99,n);
  else delete cart[p.id];
  saveShop('cart',cart);
}
function toggleCompare(id) {
  compared=compared.includes(id)?compared.filter(x=>x!==id):[...compared,id].slice(0,3);
  saveShop('compare',compared);
}
function action(text,fn) {
  const b=node('button',text);
  b.type='button';
  b.className='shop-action';
  b.addEventListener('click',fn);
  return b;
}
function labelAction(b) {
  if(b.dataset.buy) {
    const n=cart[b.dataset.buy]||0;
    b.textContent=n?'Добавить ещё ('+n+')':'В корзину';
    b.disabled=n>=99;
  } else {
    const on=compared.includes(Number(b.dataset.compare));
    b.setAttribute('aria-pressed',String(on));
    b.textContent=on?'В сравнении ✓':'Сравнить';
    b.disabled=!on && compared.length>=3;
  }
}
function shopActions(p) {
  const box=node('div');
  box.className='shop-actions';
  if(p.available){
    const b=action('',()=>setQty(p,(cart[p.id]||0)+1));
    b.dataset.buy=p.id;
    box.append(b);
  }
  if($('#comparison')){
    const b=action('',()=>toggleCompare(p.id));
    b.dataset.compare=p.id;
    box.append(b);
  }
  Array.from(box.children).forEach(labelAction);
  return box;
}
function cartTotal(){return entries().reduce((sum,p)=>sum+discountedPrice(p)*cart[p.id],0);}
function orderLines(){
  return [...entries().map(p=>p.name+' — '+cart[p.id]+' × '+formatPrice(discountedPrice(p))+' = '+formatPrice(cart[p.id]*discountedPrice(p))), 'Итого: '+formatPrice(cartTotal())];
}
function drawCart(){
  const section=$('#basket');
  section.hidden=false;
  $('main h1').textContent='Корзина';
  $('#order').hidden=!entries().length;
  for(const field of [$('#items'),$('[name=quantity]')]){
    field.disabled=true;
    field.closest('label').hidden=true;
  }
  $('#sum').hidden=true;
  section.replaceChildren();
  for(const p of entries()){
    const row=node('div');
    row.className='basket-row';
    const controls=node('div');
    controls.className='qty-controls';
    for(const delta of [-1,1]){
      const b=action(delta<0?'−':'+',()=>{
        setQty(p,cart[p.id]+delta);
        const next=document.getElementById(b.id);
        (next && !next.disabled ? next : section.querySelector('button,a'))?.focus();
      });
      b.id='qty-'+p.id+'-'+(delta<0?'less':'more');
      b.setAttribute('aria-label',(delta<0?'Убрать одну: ':'Добавить одну: ')+p.name);
      b.disabled=delta>0 && cart[p.id]>=99;
      if(delta>0)controls.append(node('span',cart[p.id]+' шт.'));
      controls.append(b);
    }
    row.append(link(p.name,'product.html?id='+p.id),node('span',formatPrice(discountedPrice(p))+' за шт.'),controls,node('strong',formatPrice(cart[p.id]*discountedPrice(p))));
    section.append(row);
  }
  section.append(node('p',entries().length?'Итого: '+formatPrice(cartTotal()):'Корзина пока пуста.'),link('Выбрать открытки →','catalog.html'));
}
function drawCompare(){
  const section=$('#comparison');
  if(!section)return;
  const items=compared.map(id=>products.find(p=>p.id===id)).filter(Boolean);
  section.hidden=!items.length;
  const table=node('table');
  for(const [name,value] of [
    ['Открытка',p=>link(p.name,'product.html?id='+p.id)],['Коллекция',p=>p.category],
    ['Цена',p=>formatPrice(discountedPrice(p))],['Скидка',p=>p.discount+'%'],
    ['Наличие',stockStatus],['Выбор',p=>action('Убрать',()=>toggleCompare(p.id))]
  ]){
    const row=node('tr'),heading=node('th',name);
    heading.scope='row';row.append(heading);
    for(const p of items){const cell=node('td');cell.append(value(p));row.append(cell);}
    table.append(row);
  }
  section.querySelector('.compare-scroll').replaceChildren(table);
}
function refreshShop(){
  const count=entries().reduce((n,p)=>n+cart[p.id],0);
  document.querySelectorAll('[data-cart-count]').forEach(el=>el.textContent=count);
  document.querySelectorAll('[data-buy],[data-compare]').forEach(labelAction);
  drawCompare();
  if(cartMode)drawCart();
}
function reloadShop(){
  cart=loadShop('cart',{});
  compared=loadShop('compare',[]);
  refreshShop();
}
window.addEventListener('storage',e=>{if(!e.key||['otsyuda.cart','otsyuda.compare'].includes(e.key))reloadShop();});
window.addEventListener('pageshow',e=>{if(e.persisted)reloadShop();});