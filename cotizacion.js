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

  const signatureSlot = opts.signatureSlot != null ? opts.signatureSlot : (
    q.status === 'Firmada'
      ? `<div class="qd-sig-box"><img src="${qtEsc(q.signature_data||'')}" alt="Firma"></div><div class="qd-sig-name">${qtEsc(q.signature_name||'')}</div>`
      : `<div class="qd-sig-line"></div>`
  );
  const acceptLabel = q.status === 'Firmada' && q.signed_at
    ? `${t.acceptedBy} · ${qtFmtDate(String(q.signed_at).slice(0,10), lang)}`
    : `${t.acceptedBy} · ${t.date}`;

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

// ----- lienzo de firma táctil, reutilizable -----
function qtSignaturePad(canvas){
  const ctx = canvas.getContext('2d');
  let drawing = false, used = false, last = null;

  function resize(){
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#14231f';
  }
  function pos(ev){
    const rect = canvas.getBoundingClientRect();
    const p = ev.touches ? ev.touches[0] : ev;
    return { x: p.clientX - rect.left, y: p.clientY - rect.top };
  }
  function start(ev){ ev.preventDefault(); drawing = true; used = true; last = pos(ev); }
  function move(ev){
    if(!drawing) return; ev.preventDefault();
    const p = pos(ev);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    last = p;
  }
  function end(){ drawing = false; }

  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  canvas.addEventListener('touchstart', start, { passive:false });
  canvas.addEventListener('touchmove', move, { passive:false });
  canvas.addEventListener('touchend', end);

  resize();
  return {
    isEmpty: () => !used,
    clear: () => { const rect = canvas.getBoundingClientRect(); ctx.clearRect(0,0,rect.width*(window.devicePixelRatio||1),rect.height*(window.devicePixelRatio||1)); used = false; },
    toDataURL: () => canvas.toDataURL('image/png')
  };
}
