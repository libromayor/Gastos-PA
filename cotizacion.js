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
    statusLabel: { Borrador: 'Borrador', Enviada: 'Enviada', Firmada: 'Firmada' }
  },
  en: {
    title: 'Quote', preparedFor: 'PREPARED FOR', service: 'SERVICE', amount: 'AMOUNT',
    totalDue: 'Total due', notes: 'NOTES', acceptedBy: 'Accepted by client', date: 'date',
    toBeScheduled: 'To be scheduled', issueDate: 'Date', validUntil: 'Valid until', serviceDate: 'Service date',
    statusLabel: { Borrador: 'Draft', Enviada: 'Sent', Firmada: 'Signed' }
  }
};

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
// opts.signatureSlot: HTML a insertar en el lugar de la firma (línea en blanco, imagen firmada, o un pad para firmar).
function qtRenderDoc(q, opts){
  opts = opts || {};
  const lang = q.language === 'en' ? 'en' : 'es';
  const t = QT[lang];
  const services = Array.isArray(q.services) ? q.services : [];
  const total = q.total != null ? Number(q.total) : qtTotal(services);
  const serviceDate = q.service_date && q.service_date.trim() ? q.service_date : t.toBeScheduled;

  const rows = services.map(s => `
    <tr>
      <td><b>${qtEsc(s.name||'')}</b>${s.description ? `<div class="qd-desc">${qtEsc(s.description)}</div>` : ''}</td>
      <td>${qtMoney(s.amount)}</td>
    </tr>`).join('') || `<tr><td colspan="2" style="color:#94a3b8">—</td></tr>`;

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
