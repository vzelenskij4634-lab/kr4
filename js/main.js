const $ = selector => document.querySelector(selector);
const money = new Intl.NumberFormat('ru-RU', {style:'currency',currency:'RUB',maximumFractionDigits:0});
function formatPrice(value) { return money.format(value); }
function discountedPrice(p) { return Math.round(p.price * (100 - p.discount) / 100); }
function stockStatus(p) { return p.available ? 'В наличии' : 'Тираж закончился'; }
function description(p) { return p.category + ' · Матовая открытка 10 × 15 см'; }
console.table(products.map(p => ({Сюжет:p.name,Цена:formatPrice(p.price),СоСкидкой:discountedPrice(p),Статус:stockStatus(p),Описание:description(p)})));
function node(tag,text='') {
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}
function link(text,url) {
  const a=node('a',text);
  a.href=url;
  return a;
}
function photo(p) {
  const image=node('img');
  const base='images/card-'+p.id+'-';
  image.src=base+'480.webp';
  image.srcset=base+'480.webp 480w, '+base+'960.webp 960w';
  image.sizes='(min-width:800px) 40vw, (min-width:580px) 48vw, 92vw';
  image.alt=p.alt;
  image.width=480;
  image.height=320;
  return image;
}
function priceLine(p) {
  const line=node('p',formatPrice(discountedPrice(p))+' ');
  if(p.discount) line.append(node('del',formatPrice(p.price)));
  return line;
}
const storageKey = 'otsyuda.favoriteIds';
function loadFavorites() {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(products.filter(p => Array.isArray(ids) && ids.includes(p.id)).map(p => p.id));
  } catch {
    return new Set();
  }
}
let favorites = loadFavorites();
function updateFavoriteControls() {
  for (const badge of document.querySelectorAll('[data-count]')) badge.textContent = favorites.size;
  for (const button of document.querySelectorAll('[data-favorite]')) {
    const active = favorites.has(Number(button.dataset.favorite));
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? '♥' : '♡';
  }
}
function favoriteButton(product) {
  const button = node('button');
  button.type = 'button';
  button.classList.add('favorite');
  button.dataset.favorite = product.id;
  button.setAttribute('aria-label', 'Избранное: ' + product.name);
  button.title = 'Избранное: ' + product.name;
  button.addEventListener('click', () => {
    if (favorites.has(product.id)) favorites.delete(product.id);
    else favorites.add(product.id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...favorites]));
    } catch {
      // При отключённом хранилище выбор доступен до ухода со страницы.
    }
    if ($('#only-saved')?.checked) {
      filterCatalog();
      const next = $('#catalog .favorite') || $('#only-saved');
      next.focus();
    }
    updateFavoriteControls();
  });
  const active = favorites.has(product.id);
  button.setAttribute('aria-pressed', String(active));
  button.textContent = active ? '♥' : '♡';
  return button;
}
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    favorites = loadFavorites();
    if ($('#catalog')) filterCatalog();
  }
  updateFavoriteControls();
});
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    favorites = loadFavorites();
    if ($('#catalog')) filterCatalog();
    updateFavoriteControls();
  }
});


function card(p) {
  const el=node('article');
  const url='product.html?id='+p.id;
  const title=node('h3');
  title.append(link(p.name,url));
  const category=node('p',p.category);
  category.classList.add('meta');
  el.append(photo(p),favoriteButton(p),category,title,priceLine(p),link('Подробнее →',url));
  el.append(shopActions(p));
  return el;
}
if($('#featured')) $('#featured').append(...products.slice(0,3).map(card));
function filterCatalog(){
  const query=$('#search').value.trim().toLowerCase();
  const cat=$('#category').value;
  const limit = Number($("#budget").value) || Infinity;
  const list=products.filter(p=>discountedPrice(p) <= limit && (!$('#only-saved').checked || favorites.has(p.id)) && p.name.toLowerCase().includes(query) && (cat==='Все коллекции'||cat===p.category));
  const sort=$('#sort').value;
  if(sort==='asc') list.sort((a,b)=>discountedPrice(a)-discountedPrice(b));
  if(sort==='desc') list.sort((a,b)=>discountedPrice(b)-discountedPrice(a));
  if(sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  $('#count').textContent=list.length?'Открыток в подборке: '+list.length:($('#only-saved').checked && !favorites.size ? 'Пока нет избранных открыток. Снимите фильтр и нажмите сердце на карточке.' : 'Ничего не найдено. Попробуйте изменить поиск или фильтры.');
  $('#catalog').replaceChildren(...list.map(card));
}
if($('#catalog')){
  const params = new URLSearchParams(location.search);
  const collection = params.get('collection');
  if (products.some(p => p.category === collection)) $('#category').value = collection;
  $('#only-saved').checked = params.get('saved') === '1';
  $('#only-saved').addEventListener('change', filterCatalog);
  $('#search').addEventListener('input',filterCatalog);
  for(const id of ['#category','#sort','#budget']) $(id).addEventListener('change',filterCatalog);
  filterCatalog();
}
const id=new URLSearchParams(location.search).get('id');
const selected=id===null?products[0]:products.find(p=>String(p.id)===id);
if($('#product')){
  const target=$('#product');
  if(!selected) target.append(node('h1','Открытка не найдена'),link('Вернуться в каталог','catalog.html'));
  else {
    document.title=selected.name+' · Отсюда';
    document.querySelector('meta[name="description"]').content =
      'Открытка «'+selected.name+'» из коллекции «'+selected.category+'» мастерской «Отсюда». Матовая бумага, формат 10 × 15 см. Цена — '+formatPrice(discountedPrice(selected))+'. '+stockStatus(selected)+'.';
    target.classList.add('detail');
    const info=node('div');
    const table=node('table');
    const caption=node('caption','Характеристики открытки');
    table.append(caption);
    for(const [key,value] of [['Коллекция',selected.category],['Размер','10 × 15 см'],['Бумага','Матовая, 300 г/м²']]){
      const row=node('tr');
      const heading=node('th',key);
      heading.scope='row';
      row.append(heading,node('td',value));table.append(row);
    }
    info.append(node('h1',selected.name),table,priceLine(selected),node('p',stockStatus(selected)));
    if(selected.available){
      const buy=link('Оформить заявку','order.html?id='+selected.id);
      buy.classList.add('btn');info.append(buy);
    }
    info.append(favoriteButton(selected),shopActions(selected));
    target.append(previewButton(selected),info);
    const related = products.filter(p => p.category === selected.category && p.id !== selected.id);
    if (related.length) {
      $('#related .grid').append(...related.map(card));
      $('#related').hidden = false;
    }
  }
}
function updateSum(){
  const item=products.find(p=>String(p.id)===$('#items').value);
  const qty=$('[name=quantity]');
  $('#sum').textContent=item && qty.validity.valid?'Итого: '+formatPrice(discountedPrice(item)*qty.valueAsNumber):'';
}
if($('#order')){
  const select=$('#items');
  for(const p of products.filter(p=>p.available)) select.add(new Option(p.name,String(p.id)));
  if(selected?.available) select.value=String(selected.id);
  select.addEventListener('change',updateSum);
  $('[name=quantity]').addEventListener('input',updateSum);
  updateSum();
}
const form=$('form');
if(form){
  form.noValidate=true;
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const result=form.querySelector('.result');
    for(const field of form.querySelectorAll('input,select,textarea')){
      const value=field.value.trim();
      let error='';
      if(!field.validity.valid || (field.required && !value)) error='Проверьте поле «'+field.labels[0].firstChild.textContent.trim()+'».';
      if(field.name==='customer' && value.length<2) error='Введите имя, минимум два символа.';
      if(field.name==='email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error='Введите электронную почту в формате name@example.ru.';
      if(field.name==='phone' && (!/^[+\d ()-]+$/.test(value)|| !/^\d{10,15}$/.test(value.replace(/\D/g,'')))) error='Введите телефон с кодом страны (10–15 цифр).';
      if(field.type==='checkbox' && !field.checked) error='Подтвердите согласие на обработку данных заявки.';
      if(error){result.textContent=error;field.focus();return;}
    }
    if (cartMode && !entries().length) { result.textContent = 'Корзина пуста.'; return; }
    const fields = new FormData(form);
    const order = form.id === 'order';
    const subject = order ? 'Заявка на открытки' : 'Вопрос о мастерской';
    const lines = [
      'Имя: ' + fields.get('customer'),
      'Почта: ' + fields.get('email')
    ];
    if (order) {
      if (cartMode) lines.push(...orderLines());
      else lines.push('Открытка: ' + form.elements.namedItem('item').selectedOptions[0].text,
        'Количество: ' + fields.get('quantity'), $('#sum').textContent);
      lines.push('Телефон: ' + fields.get('phone'));
      if (fields.get('date')) lines.push('Дата связи: ' + fields.get('date'));
      if (fields.get('comment')) lines.push('Комментарий: ' + fields.get('comment'));
    } else {
      lines.push(fields.get('message'));
    }
    const recipient = 'vzelenskij4634@gmail.com';
    result.textContent = 'Отправьте письмо из почтового приложения. Если оно не открылось, напишите на ' + recipient + '.';
    window.location.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(lines.join('\r\n'));
  });
}


updateFavoriteControls();
const mapButton = $('#load-map');
if (mapButton) {
  const panel = $('#map-panel');
  const sketch = panel.firstElementChild;
  mapButton.addEventListener('click', () => {
    if (panel.contains(sketch)) {
      const frame = node('iframe');
      frame.title = 'Яндекс Карта: Крымская набережная, Москва';
      frame.src = 'https://yandex.ru/map-widget/v1/?text=' + encodeURIComponent('Москва, Крымская набережная') + '&z=16';
      panel.replaceChildren(frame);
      mapButton.textContent = 'Вернуться к схеме';
    } else {
      panel.replaceChildren(sketch);
      mapButton.textContent = 'Загрузить Яндекс Карту';
    }
  });
}

const surprise = document.querySelector('#surprise');
if (surprise) {
  surprise.addEventListener('click', () => {
    const available = products.filter(product => product.available);
    const pick = available[Math.floor(Math.random() * available.length)];
    location.assign('product.html?id=' + pick.id);
  });
}
// Show a compact navigation control on small screens.
const navigation = document.querySelector('header nav');
if (navigation) {
  navigation.id = 'shop-navigation';
  const menu = node('button', 'Меню');
  menu.type = 'button';
  menu.className = 'mobile-menu';
  menu.setAttribute('aria-controls', navigation.id);
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Закрыть меню' : 'Меню';
  }
  toggleMenu(false);
  navigation.before(menu);
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') === 'false'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.offsetWidth && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });
  window.addEventListener('pageshow', () => toggleMenu(false));
}
function previewButton(product) {
  const button = node('button');
  button.type = 'button';
  button.className = 'preview-button';
  button.append(photo(product), node('span', 'Рассмотреть открытку'));
  const dialog = node('dialog');
  dialog.className = 'art-preview';
  dialog.setAttribute('aria-label', product.name);
  const close = node('button', 'Закрыть');
  const zoom = node('button', 'Увеличить');
  zoom.setAttribute('aria-pressed', 'false');
  const toolbar = node('div');
  toolbar.append(zoom, close);
  const viewport = node('div');
  viewport.className = 'art-viewport';
  const image = node('img');
  image.alt = product.alt;
  image.width = 960;
  image.height = 640;
  viewport.append(image);
  dialog.append(toolbar, viewport);
  document.body.append(dialog);
  button.addEventListener('click', () => {
    image.src = 'images/card-' + product.id + '-960.webp';
    viewport.classList.remove('zoomed');
    zoom.textContent = 'Увеличить';
    zoom.setAttribute('aria-pressed','false');
    dialog.showModal();
  });
  zoom.addEventListener('click', () => {
    const active = viewport.classList.toggle('zoomed');
    zoom.textContent = active ? 'Уменьшить' : 'Увеличить';
    zoom.setAttribute('aria-pressed', String(active));
  });
  close.addEventListener('click', () => dialog.close());
  return button;
}

function updateRecent() {
  const key = 'otsyuda.recent';
  try {
    let ids = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(ids)) ids = [];
    if ($('#product') && selected) {
      ids = [selected.id, ...ids.filter(value => value !== selected.id)].slice(0, 4);
      localStorage.setItem(key, JSON.stringify(ids));
    }
    const section = $('#recent');
    if (section) {
      const items = ids.map(value => products.find(product => product.id === value)).filter(Boolean);
      section.querySelector('.grid').replaceChildren(...items.map(card));
      section.hidden = !items.length;
    }
  } catch { /* The catalog also works without browser storage. */ }
}
updateRecent();
window.addEventListener('pageshow', event => { if (event.persisted) updateRecent(); });

if ($('#order')) {
  const order = $('#order');
  const key = 'otsyuda.orderDraft';
  const fields = Array.from(order.elements).filter(field => field.name);
  try {
    const draft = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (draft) {
      for (const field of fields) {
        if (typeof draft[field.name] !== 'string') continue;
        if (field.name === 'item' && ((id !== null && draft.source !== id) || !products.some(p => p.available && String(p.id) === draft.item))) continue;
        field.value = draft[field.name];
      }
      updateSum();
      $('#draft-note').textContent = 'Данные восстановлены из черновика этой вкладки.';
    }
    order.addEventListener('input', () => {
      const data = Object.fromEntries(fields.map(field => [field.name, field.value]));
      data.source = id;
      try { sessionStorage.setItem(key, JSON.stringify(data)); }
      catch { $('#draft-note').textContent = 'Сохранение черновика недоступно.'; }
    });
  } catch { $('#draft-note').textContent = 'Сохранение черновика недоступно.'; }
}
refreshShop();
