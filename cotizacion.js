// ====== CONFIGURACIÓN FIJA DE P&A CLEANING SERVICES LLC ======
// Edita estos datos aquí; se usan en todas las cotizaciones.
const QUOTE_CONFIG = {
  SUPABASE_URL: 'https://cavbrceqokdhmsyqnnky.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_kDNjsr9oUeq7K-d-4VmWHQ_AScPEB9T',
  email: 'info@pacleaningservicesllc.com',
  phone: '', // FALTA: pon aquí el teléfono de la empresa, ej. "(305) 000-0000"
  instagram: '', // FALTA: pon aquí el usuario de Instagram, ej. "@pacleaningservicesllc"
  payment: {
    es: 'Zelle, efectivo o cheque a nombre de P&A Cleaning Services LLC. Pago al completar el servicio.',
    en: 'Zelle, cash or check payable to P&A Cleaning Services LLC. Payment due upon completion of service.'
  },
  // Planes de mantenimiento por defecto para el modelo "Con planes de mantenimiento"
  // (sin precio: cada cotización pone su propio precio).
  defaultPlans: [
    { name_es: 'Mantenimiento semanal', name_en: 'Weekly Maintenance Cleaning', period_es: '/ semana', period_en: '/ week', price: null },
    { name_es: 'Mantenimiento quincenal', name_en: 'Biweekly Maintenance Cleaning', period_es: '/ cada 2 semanas', period_en: '/ every 2 weeks', price: null },
    { name_es: 'Mantenimiento mensual', name_en: 'Monthly Maintenance Cleaning', period_es: '/ mes', period_en: '/ month', price: null }
  ],
  notesList: {
    es: [
      'Esta cotización tiene una vigencia de 30 días desde la fecha de emisión.',
      'P&A Cleaning Services aporta los productos y equipos de limpieza.',
      'El cliente debe garantizar el acceso al lugar en el horario acordado.',
      'Trabajos adicionales no incluidos aquí se cotizan por separado y requieren la aprobación del cliente.',
      'Garantía de satisfacción: si algo no quedó bien, avísanos dentro de 24 horas y lo corregimos sin costo.'
    ],
    en: [
      'This quote is valid for 30 days from the issue date.',
      'P&A Cleaning Services provides all cleaning products and equipment.',
      'The client must provide access to the premises at the agreed time.',
      'Additional work not listed here is quoted separately and requires client approval.',
      'Satisfaction guarantee: let us know within 24 hours of any issue and we will fix it at no cost.'
    ]
  }
};
// ===============================================================

const QT = {
  es: {
    title: 'Cotización', preparedFor: 'PREPARADA PARA', service: 'SERVICIO', amount: 'IMPORTE',
    totalDue: 'Total a pagar', notes: 'NOTAS', acceptedBy: 'Aceptado por el cliente', date: 'fecha',
    toBeScheduled: 'Por acordar', issueDate: 'Fecha', validUntil: 'Válida hasta', serviceDate: 'Fecha del servicio',
    plansHeader: 'PLAN DE MANTENIMIENTO · MARQUE LA OPCIÓN QUE DESEA',
    statusLabel: { Borrador: 'Borrador', Enviada: 'Enviada', Firmada: 'Firmada' }
  },
  en: {
    title: 'Quote', preparedFor: 'PREPARED FOR', service: 'SERVICE', amount: 'AMOUNT',
    totalDue: 'Total due', notes: 'NOTES', acceptedBy: 'Accepted by client', date: 'date',
    toBeScheduled: 'To be scheduled', issueDate: 'Date', validUntil: 'Valid until', serviceDate: 'Service date',
    plansHeader: 'MAINTENANCE PLAN · CHECK YOUR PREFERRED OPTION',
    statusLabel: { Borrador: 'Draft', Enviada: 'Sent', Firmada: 'Signed' }
  }
};

// Texto bilingüe en un objeto {campo_es, campo_en}: si falta el inglés, usa el español.
function qtBi(obj, field, lang){
  const es = obj && obj[field + '_es'] || '';
  const en = obj && obj[field + '_en'] || '';
  return lang === 'en' ? (en || es) : es;
}
// service_date: null/vacío => "Por acordar"/"To be scheduled"; fecha ISO => formateada; texto libre => tal cual.
function qtServiceDateText(serviceDate, lang){
  if(!serviceDate || !serviceDate.trim()) return QT[lang].toBeScheduled;
  if(/^\d{4}-\d{2}-\d{2}$/.test(serviceDate)) return qtFmtDate(serviceDate, lang);
  return serviceDate;
}
function qtSamePlan(a, b){ return JSON.stringify(a) === JSON.stringify(b); }
// Un plan sin precio no se muestra en el PDF ni en firmar.html.
function qtPlanHasPrice(p){ return p && p.price != null && p.price !== '' && isFinite(Number(p.price)); }
// Índice del plan elegido (plan_choice) dentro de q.plans, o -1 si no hay.
function qtPlanChoiceIndex(q){
  if(!q || !q.plan_choice || !Array.isArray(q.plans)) return -1;
  return q.plans.findIndex(p => qtSamePlan(p, q.plan_choice));
}

function qtClient(){ return supabase.createClient(QUOTE_CONFIG.SUPABASE_URL, QUOTE_CONFIG.SUPABASE_ANON_KEY); }
function qtEsc(s){ return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function qtMoney(n){ return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n||0); }
function qtLabel(n){ return 'C' + n; }
function qtToday(){ const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
function qtPlus30(dateStr){ const d = dateStr ? new Date(dateStr+'T00:00:00') : new Date(); d.setDate(d.getDate()+30); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); }
function qtFmtDate(d, lang){
  if(!d) return '';
  const [y,m,dd] = d.split('-');
  return new Date(+y,+m-1,+dd).toLocaleDateString(lang==='en'?'en-US':'es-US',{day:'numeric',month:'short',year:'numeric'});
}
// Fecha + hora (para el momento exacto de la firma). Acepta un timestamp ISO completo.
function qtFmtDateTime(iso, lang){
  if(!iso) return '';
  const d = new Date(iso);
  if(isNaN(d.getTime())) return '';
  return d.toLocaleString(lang==='en'?'en-US':'es-US',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
}
// Una firma válida es un PNG en base64 con contenido real (no el "data:," vacío
// que produce un lienzo de tamaño cero).
function qtValidSignature(data){
  return typeof data === 'string' && data.indexOf('data:image/png;base64,') === 0 && data.length > 100;
}
function qtTotal(services){ return (services||[]).reduce((s,x)=>s+(Number(x.amount)||0),0); }

// Construye el HTML de la cotización lista para pantalla/impresión.
// lang: 'es' o 'en' (independiente del idioma por defecto guardado en q.language).
// opts.signatureSlot: HTML a insertar en el lugar de la firma (línea en blanco, imagen firmada, o un pad para firmar).
// opts.activeIndex: índice del plan marcado (elegido) en q.plans, o -1/undefined si ninguno.
// opts.interactivePlans: si es true, las filas de plan llevan data-plan-index para poder enlazarles clic.
function qtRenderDoc(q, lang, opts){
  opts = opts || {};
  lang = lang === 'en' ? 'en' : 'es';
  const t = QT[lang];
  const services = Array.isArray(q.services) ? q.services : [];
  const plans = Array.isArray(q.plans) ? q.plans : [];
  const total = q.total != null ? Number(q.total) : qtTotal(services);
  const serviceDate = qtServiceDateText(q.service_date, lang);
  const activeIndex = opts.activeIndex != null ? opts.activeIndex : -1;

  const rows = services.map(s => {
    const name = qtBi(s,'name',lang), desc = qtBi(s,'description',lang);
    return `
    <tr>
      <td><b>${qtEsc(name)}</b>${desc ? `<div class="qd-desc">${qtEsc(desc)}</div>` : ''}</td>
      <td>${qtMoney(s.amount)}</td>
    </tr>`;
  }).join('') || `<tr><td colspan="2" style="color:#94a3b8">—</td></tr>`;

  const plansBlock = !plans.some(qtPlanHasPrice) ? '' : `
    <div class="qd-plans">
      <div class="qd-notes-label">${t.plansHeader}</div>
      ${plans.map((p,i) => !qtPlanHasPrice(p) ? '' : `
        <div class="qd-plan-row"${opts.interactivePlans ? ` data-plan-index="${i}"` : ''}>
          <span class="qd-checkbox${i===activeIndex?' checked':''}"></span>
          <span class="qd-plan-name">${qtEsc(qtBi(p,'name',lang))}</span>
          <span class="qd-plan-price">${qtMoney(p.price)} ${qtEsc(qtBi(p,'period',lang))}</span>
        </div>`).join('')}
    </div>`;

  const notes = QUOTE_CONFIG.notesList[lang].map(n => `<li>${qtEsc(n)}</li>`).join('');

  const contactBits = [QUOTE_CONFIG.email, QUOTE_CONFIG.phone, QUOTE_CONFIG.instagram].filter(Boolean);

  let signatureSlot, acceptLabel;
  if(q.status === 'Firmada'){
    const sigImg = qtValidSignature(q.signature_data)
      ? `<div class="qd-sig-box"><img class="qd-sig-img" src="${qtEsc(q.signature_data)}" alt="Firma" onclick="qtOpenSigLightbox(this.src)"></div>`
      : '';
    signatureSlot = `${sigImg}<div class="qd-sig-name">${qtEsc(q.signature_name||'')}</div>`;
    acceptLabel = `${t.acceptedBy} · ${qtEsc(qtFmtDateTime(q.signed_at, lang))}`;
  } else {
    signatureSlot = `<div class="qd-sig-line"></div>`;
    acceptLabel = `${t.acceptedBy} · ${t.date}`;
  }

  return `
    <div class="qd-head">
      <img src="logo.png" alt="P&amp;A Cleaning Services">
      <div class="qd-title">
        <h1>${t.title}</h1>
        <div class="qd-num">${qtEsc(qtLabel(q.number))}</div>
      </div>
    </div>
    <div class="qd-meta">
      <div><span>${t.issueDate}</span><b>${qtFmtDate(q.issue_date, lang)}</b></div>
      <div><span>${t.validUntil}</span><b>${qtFmtDate(q.valid_until, lang)}</b></div>
      <div><span>${t.serviceDate}</span><b>${qtEsc(serviceDate)}</b></div>
    </div>
    <div class="qd-client">
      <div class="qd-client-label">${t.preparedFor}</div>
      <div class="qd-client-name">${qtEsc(q.client_name||'')}</div>
      <div class="qd-client-sub">${[q.client_address, q.client_phone].filter(Boolean).map(qtEsc).join(' · ')}</div>
    </div>
    <table class="qd-table">
      <thead><tr><th>${t.service}</th><th>${t.amount}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="qd-total"><span>${t.totalDue}</span><b>${qtMoney(total)} USD</b></div>
    <div class="qd-payment">${qtEsc(QUOTE_CONFIG.payment[lang])}</div>
    ${plansBlock}
    <div class="qd-notes">
      <div class="qd-notes-label">${t.notes}</div>
      <ul>${notes}</ul>
    </div>
    <div class="qd-accept">
      ${signatureSlot}
      <div class="qd-accept-label">${acceptLabel}</div>
    </div>
    ${contactBits.length ? `<div class="qd-footer">${contactBits.map(qtEsc).join(' · ')}</div>` : ''}
  `;
}

// Toca la firma en la vista para verla grande.
function qtOpenSigLightbox(src){
  let lb = document.getElementById('qtSigLightbox');
  if(!lb){
    lb = document.createElement('div');
    lb.id = 'qtSigLightbox';
    lb.className = 'qt-lightbox no-print';
    lb.innerHTML = '<img>';
    lb.onclick = () => lb.classList.remove('open');
    document.body.appendChild(lb);
  }
  lb.querySelector('img').src = src;
  lb.classList.add('open');
}

// ----- lienzo de firma táctil, reutilizable -----
// Solo eventos pointer (con setPointerCapture) para que funcione igual con
// dedo, mouse o lápiz, y sin los dobles disparos que causan problemas en
// navegadores embebidos (como el de WhatsApp).
function qtSignaturePad(canvas){
  const ctx = canvas.getContext('2d');
  let sized = false, drawing = false, last = null, cssW = 0, cssH = 0;

  canvas.style.touchAction = 'none';
  canvas.style.userSelect = 'none';
  canvas.style.webkitUserSelect = 'none';
  canvas.style.webkitTouchCallout = 'none';

  function resize(){
    const rect = canvas.getBoundingClientRect();
    if(rect.width < 2 || rect.height < 2){ sized = false; return; }
    let prevImg = null;
    if(sized && !isEmptyPixels()){ try{ prevImg = canvas.toDataURL('image/png'); }catch(_){} }
    const ratio = window.devicePixelRatio || 1;
    cssW = rect.width; cssH = rect.height;
    canvas.width = Math.round(cssW * ratio);
    canvas.height = Math.round(cssH * ratio);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#14231f';
    sized = true;
    if(prevImg){
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, cssW, cssH);
      img.src = prevImg;
    }
  }
  function isEmptyPixels(){
    if(!sized || !canvas.width || !canvas.height) return true;
    try{
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      for(let i = 3; i < d.length; i += 4){ if(d[i] !== 0) return false; }
      return true;
    }catch(_){ return true; }
  }
  function pos(ev){
    const rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }
  function start(ev){
    if(!sized) resize();
    if(!sized) return;
    ev.preventDefault();
    try{ canvas.setPointerCapture(ev.pointerId); }catch(_){}
    drawing = true; last = pos(ev);
  }
  function move(ev){
    if(!drawing) return; ev.preventDefault();
    const p = pos(ev);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  }
  function stop(ev){
    if(!drawing) return;
    drawing = false;
    try{ canvas.releasePointerCapture(ev.pointerId); }catch(_){}
  }

  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  if(ro) ro.observe(canvas);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();

  return {
    isSized: () => sized,
    isEmpty: isEmptyPixels,
    clear: () => { if(sized) ctx.clearRect(0,0,cssW,cssH); },
    // Genera la firma a partir de un texto en cursiva (plan B si no se puede dibujar).
    drawText: (text) => {
      if(!sized) resize();
      if(!sized) return false;
      ctx.clearRect(0,0,cssW,cssH);
      ctx.fillStyle = '#14231f';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      let size = Math.floor(cssH * 0.55);
      const maxW = cssW * 0.9;
      do{
        ctx.font = `italic ${size}px "Snell Roundhand","Brush Script MT","Segoe Script",cursive`;
        if(ctx.measureText(text).width <= maxW || size <= 10) break;
        size -= 2;
      } while(true);
      ctx.fillText(text, cssW/2, cssH/2, maxW);
      return true;
    },
    // PNG en base64 solo si el lienzo tiene tamaño, tiene trazo real y el
    // formato es válido; null en cualquier otro caso (para no poder enviar
    // una firma vacía o rota).
    toPngOrNull: () => {
      if(!sized || isEmptyPixels()) return null;
      let url; try{ url = canvas.toDataURL('image/png'); }catch(_){ return null; }
      return qtValidSignature(url) ? url : null;
    }
  };
}
