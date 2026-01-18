/* TwinFab One-Page Site interactions + Live Ops simulation (no external libs) */

const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

// Mobile nav
const burger = $('.hamburger');
const mobile = $('.mobile');
if (burger && mobile){
  burger.addEventListener('click', () => {
    const open = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', String(!open));
    mobile.style.display = open ? 'none' : 'block';
    mobile.setAttribute('aria-hidden', String(open));
  });
  $$('.mobile__links a').forEach(a => a.addEventListener('click', () => {
    burger.setAttribute('aria-expanded','false');
    mobile.style.display = 'none';
    mobile.setAttribute('aria-hidden','true');
  }));
}

// Back to top
const toTop = $('.toTop');
if (toTop){
  toTop.addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));
  window.addEventListener('scroll', () => {
    toTop.style.opacity = window.scrollY > 800 ? '1' : '0';
    toTop.style.pointerEvents = window.scrollY > 800 ? 'auto' : 'none';
  }, {passive:true});
}

// Reveal on scroll
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting){
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
},{threshold:0.12});
$$('.reveal').forEach(el => io.observe(el));

// Active nav highlighting
const sections = $$('section[id]');
const navLinks = $$('.nav__links a');
const spy = new IntersectionObserver(entries => {
  const visible = entries.filter(e => e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
  if (!visible) return;
  const id = visible.target.getAttribute('id');
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
},{rootMargin:'-35% 0px -55% 0px', threshold:[0.05,0.2,0.4]});
sections.forEach(s => spy.observe(s));

// Footer year
const yearEl = $('#year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

// Architecture tooltip
const ARCH = {
  sources: {t:'Data Sources', d:'Ingest sensors, SCADA, MES, and IoT streams. The goal is continuous situational awareness across zones, tools, and filtration.'},
  physics:  {t:'Physics Simulation', d:'CFD knowledge and validated physics describe airflow patterns, stagnation regions, and transport behaviors that drive contamination risk.'},
  ai:      {t:'Physics-Informed AI', d:'Reduced-order models accelerate physics so the twin can update in near real time while preserving physical constraints.'},
  state:   {t:'Live Twin State', d:'State estimation synchronizes the twin with live signals and produces virtual sensors that infer conditions between gauges.'},
  predict: {t:'Predictions & Alerts', d:'The twin forecasts risk and recommends actions—helping teams intervene earlier and prioritize investigation.'},
  sandbox: {t:'What-If Sandbox', d:'Simulate parameter changes (fan speed, filtration health, layouts) to compare tradeoffs and plan safe operational moves.'},
  dash:    {t:'Dashboards & APIs', d:'Expose the twin via dashboards and integration-friendly APIs so teams can operationalize insights within existing workflows.'},
};
$$('.arch__node').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.arch__node').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    const key = btn.dataset.arch;
    const d = ARCH[key];
    if (!d) return;
    $('#archTitle').textContent = d.t;
    $('#archText').textContent = d.d;
  });
});

// Contact form: mailto composition
const contactForm = $('#contactForm');
if (contactForm){
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const name = (fd.get('name')||'').toString();
    const email = (fd.get('email')||'').toString();
    const company = (fd.get('company')||'').toString();
    const role = (fd.get('role')||'').toString();
    const interest = (fd.get('interest')||'').toString();
    const msg = (fd.get('message')||'').toString();

    const subject = `TwinFab inquiry: ${interest}`;
    const body = [
      'Hi TwinFab team,',
      '',
      'I’m reaching out about:',
      `- Interest: ${interest}`,
      `- Name: ${name}`,
      `- Work email: ${email}`,
      `- Company: ${company}`,
      `- Role: ${role}`,
      '',
      'Message:',
      msg,
      '',
      'Thanks,'
    ].join('\n');

    const href = `mailto:contact@twinfab.ai?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
  });
}

// ------------------------------
// Live Fab Operations Center (interactive demo simulation)
// ------------------------------
const fan = $('#fanSpeed');
const filter = $('#filterHealth');
const aiSwitch = $('#aiSwitch');

function clamp(n,min,max){return Math.max(min, Math.min(max,n));}
function lerp(a,b,t){return a+(b-a)*t;}

function computeRisk(fanPct, filterPct, aiOn){
  // Lower fan speed saves energy but increases risk. Lower filter health increases risk.
  const fanRisk = (100 - fanPct) / 100;        // 0..1
  const filterRisk = (100 - filterPct) / 100;  // 0..1
  let risk = 0.58*fanRisk + 0.85*filterRisk;
  if (aiOn) risk *= 0.85; // AI mode mitigates through auto-optimize
  return clamp(risk, 0, 1.25);
}

function riskLabel(r){
  if (r < 0.45) return {txt:'Optimal', cls:'ok'};
  if (r < 0.80) return {txt:'Warning', cls:'warn'};
  return {txt:'Critical', cls:'crit'};
}

function updateZones(risk, fanPct, filterPct, aiOn){
  // Create a deterministic pattern with a few hotspots that intensify with risk
  const zones = $$('.zone');
  const base = risk;
  // pseudo-random seeds per zone id
  zones.forEach((z,i) => {
    const seed = (i*37 + 11) % 13;
    const wobble = (Math.sin((seed+1) * 1.7) + 1) / 2; // 0..1
    // Hotspots: center/right zones more sensitive
    const hotspot = (i===2||i===6||i===10||i===11) ? 0.22 : (i===7||i===10?0.18:0.12);
    let local = base + hotspot + 0.18*(wobble-0.5);
    // Higher fan speed reduces local stagnation; aging filter increases local
    local -= (fanPct/100)*0.15;
    local += ((100-filterPct)/100)*0.25;
    if (aiOn) local -= 0.06;

    z.classList.remove('opt','warn','crit');
    if (local < 0.45) z.classList.add('opt');
    else if (local < 0.80) z.classList.add('warn');
    else z.classList.add('crit');
  });
}

function drawLine(canvas, series){
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.clientWidth * devicePixelRatio;
  const h = canvas.height = canvas.clientHeight * devicePixelRatio;
  ctx.clearRect(0,0,w,h);

  // grid
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1 * devicePixelRatio;
  ctx.strokeStyle = 'rgba(7,16,26,0.12)';
  for (let i=0;i<5;i++){
    const y = (h*0.12) + i*(h*0.18);
    ctx.beginPath(); ctx.moveTo(w*0.08,y); ctx.lineTo(w*0.96,y); ctx.stroke();
  }

  // axis labels (minimal)
  ctx.fillStyle = 'rgba(7,16,26,0.55)';
  ctx.font = `${12*devicePixelRatio}px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial`;
  ctx.fillText('0', w*0.04, h*0.92);

  // normalize series
  const maxV = Math.max(...series, 1);
  const minV = Math.min(...series, 0);
  const pad = (maxV-minV) * 0.08;
  const lo = minV - pad;
  const hi = maxV + pad;

  const x0=w*0.08, x1=w*0.96, y0=h*0.88, y1=h*0.14;

  ctx.beginPath();
  series.forEach((v,idx)=>{
    const t = idx/(series.length-1);
    const x = lerp(x0,x1,t);
    const y = lerp(y0,y1,(v-lo)/(hi-lo));
    if(idx===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.strokeStyle = 'rgba(26,160,255,0.95)';
  ctx.lineWidth = 3*devicePixelRatio;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // fill under
  ctx.lineTo(x1,y0); ctx.lineTo(x0,y0); ctx.closePath();
  ctx.fillStyle = 'rgba(26,160,255,0.10)';
  ctx.fill();
}

function drawBars(canvas, a, b){
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.clientWidth * devicePixelRatio;
  const h = canvas.height = canvas.clientHeight * devicePixelRatio;
  ctx.clearRect(0,0,w,h);

  // grid
  ctx.lineWidth = 1*devicePixelRatio;
  ctx.strokeStyle = 'rgba(7,16,26,0.12)';
  for (let i=0;i<5;i++){
    const y = (h*0.14) + i*(h*0.18);
    ctx.beginPath(); ctx.moveTo(w*0.08,y); ctx.lineTo(w*0.96,y); ctx.stroke();
  }

  const maxV = Math.max(...a, ...b, 1);
  const x0=w*0.10, x1=w*0.96, y0=h*0.88, y1=h*0.16;
  const n=a.length;
  const groupW = (x1-x0)/n;
  const barW = groupW*0.28;

  for (let i=0;i<n;i++){
    const ax = x0 + i*groupW + groupW*0.22;
    const bx = x0 + i*groupW + groupW*0.54;
    const ah = (a[i]/maxV) * (y0-y1);
    const bh = (b[i]/maxV) * (y0-y1);

    ctx.fillStyle = 'rgba(7,16,26,0.35)';
    ctx.fillRect(ax, y0-ah, barW, ah);

    // With TwinFab: accent gradient
    const g = ctx.createLinearGradient(0,y0-bh,0,y0);
    g.addColorStop(0,'rgba(34,242,177,0.95)');
    g.addColorStop(1,'rgba(26,160,255,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(bx, y0-bh, barW, bh);

    // minimal x labels
    ctx.fillStyle = 'rgba(7,16,26,0.55)';
    ctx.font = `${11*devicePixelRatio}px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial`;
    ctx.fillText(`D${i+1}`, x0 + i*groupW + groupW*0.30, h*0.96);
  }

  // legend
  ctx.fillStyle = 'rgba(7,16,26,0.62)';
  ctx.font = `${12*devicePixelRatio}px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial`;
  ctx.fillText('Standard Fab', w*0.10, h*0.10);
  ctx.fillText('With TwinFab', w*0.55, h*0.10);
}

function updateLiveOps(){
  if (!fan || !filter) return;
  const fanPct = Number(fan.value);
  const filterPct = Number(filter.value);
  const aiOn = aiSwitch?.classList.contains('on') || false;

  $('#fanVal').textContent = `${fanPct}%`;
  $('#filterVal').textContent = `${filterPct}%`;

  // KPI: energy savings rises when fan speed lower, slightly improved by AI mode
  let energy = clamp((100 - fanPct) * 0.8, 0, 70);
  if (aiOn) energy = clamp(energy + 6, 0, 75);
  $('#energyVal').textContent = `${Math.round(energy)}%`;

  const risk = computeRisk(fanPct, filterPct, aiOn);
  const r = riskLabel(risk);
  const riskEl = $('#riskVal');
  riskEl.textContent = r.txt;
  riskEl.classList.remove('ok','warn','crit');
  riskEl.classList.add(r.cls);

  updateZones(risk, fanPct, filterPct, aiOn);

  // Particle count series (0.5 µm) — illustrative; trend increases with risk
  const base = lerp(8, 22, clamp(risk/1.0, 0, 1));
  const series = Array.from({length:40}, (_,i)=>{
    const t = i/39;
    const drift = t*lerp(2, 8, clamp(risk,0,1));
    const noise = (Math.sin(i*0.6)+Math.sin(i*0.17))*0.7;
    return clamp(base + drift + noise, 0, 80);
  });
  const pc = $('#particleChart');
  if (pc) drawLine(pc, series);

  // Yield loss trend bars (standard vs with TwinFab). With TwinFab improves as risk rises.
  const standard = [18, 22, 24, 21, 23].map(v => v + Math.round(risk*6));
  const improvement = lerp(0.62, 0.32, clamp(risk,0,1)); // fraction of standard
  const withTwinFab = standard.map(v => Math.max(2, Math.round(v*improvement)));
  const yc = $('#yieldChart');
  if (yc) drawBars(yc, standard, withTwinFab);
}

if (aiSwitch){
  aiSwitch.addEventListener('click', () => {
    aiSwitch.classList.toggle('on');
    const t = $('#aiText');
    if (t) t.textContent = aiSwitch.classList.contains('on') ? 'Auto-optimize settings' : 'Manual mode';
    updateLiveOps();
  });
}
if (fan){ fan.addEventListener('input', updateLiveOps); }
if (filter){ filter.addEventListener('input', updateLiveOps); }
window.addEventListener('resize', () => {
  // redraw charts on resize
  updateLiveOps();
});

// ------------------------------
// Impact calculator
// ------------------------------
const rev = $('#revInput');
const loss = $('#lossRate');
const lossVal = $('#lossVal');
const calc = $('#calcBtn');

function fmtMoney(n){
  // n in dollars
  if (n >= 1e9) return `$${(n/1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n/1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n/1e3).toFixed(1)}K`;
  return `$${Math.round(n).toLocaleString()}`;
}

function computeSavings(){
  const revenueM = clamp(Number(rev?.value || 0), 0, 100000);
  const lossPct = clamp(Number(loss?.value || 0.5), 0.5, 10);
  if (lossVal) lossVal.textContent = `${lossPct.toFixed(1)}`;

  // Benchmark: reduce contamination-related yield loss by 50% (illustrative)
  const annualLoss = revenueM * 1_000_000 * (lossPct/100);
  const savings = annualLoss * 0.50;

  const money = $('#savingsVal');
  const desc = $('#savingsExplain');
  if (money) money.textContent = fmtMoney(savings);
  if (desc) desc.textContent = `By avoiding ~50% of your projected contamination losses through earlier detection and intervention.`;
}

if (loss){ loss.addEventListener('input', computeSavings); }
if (rev){ rev.addEventListener('input', () => { /* update on type */ }); }
if (calc){ calc.addEventListener('click', (e) => { e.preventDefault(); computeSavings(); }); }

// Initial paint
updateLiveOps();
computeSavings();
