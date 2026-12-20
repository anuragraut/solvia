// ---- Settings you may want to change ----
const SALES_EMAIL = 'info.orionstore@gmail.com'; // also appears in index.html

// SI single-phase models and rated output in kW, smallest first (from the datasheet)
const SI_MODELS = [['SI-5K-P1-GT', 5], ['SI-5.5K-P1-GT', 5.5], ['SI-6K-P1-GT', 6]];

// Rough average of peak sun hours per day
const SUN_HOURS = { india: 5, europe: 3.5, namerica: 4.5, latam: 5, mideast: 5.8, africa: 5.5, seasia: 4.5, oceania: 4.5 };
// Regions where homes often don't have the 220/230 V single-phase supply the SI needs
const CHECK_VOLTAGE = ['namerica', 'latam'];
const SYSTEM_YIELD = 0.8; // 20% losses

const $ = id => document.getElementById(id);
document.documentElement.classList.add('js');

// ---- Mobile menu ----
const menuBtn = document.querySelector('.menu-btn');
const nav = $('nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
}
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

// ---- Hero photos ----
const slides = [...document.querySelectorAll('.slide')];
const picks = [...document.querySelectorAll('.dots button:not(.pause)')];
const pauseBtn = document.querySelector('.pause');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let current = 0, timer = null;
function showSlide(n) {
  current = n % slides.length;
  slides.forEach((s, i) => {
    if (i === current && s.dataset.bg) { s.style.backgroundImage = `url(${s.dataset.bg})`; delete s.dataset.bg; }
    s.classList.toggle('on', i === current);
    picks[i].setAttribute('aria-pressed', i === current);
  });
}
function play(on) {
  clearInterval(timer);
  timer = on ? setInterval(() => showSlide(current + 1), 6000) : null;
  pauseBtn.textContent = on ? 'Pause' : 'Play';
}
picks.forEach((b, i) => b.addEventListener('click', () => { play(false); showSlide(i); }));
pauseBtn.addEventListener('click', () => play(!timer));
play(!calm);

// ---- Reveal on scroll ----
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(items => items.forEach(i => {
    if (i.isIntersecting) { i.target.classList.add('seen'); io.unobserve(i.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  reveals.forEach(el => io.observe(el));
} else reveals.forEach(el => el.classList.add('seen'));

// ---- Size calculator ----
const sizer = $('sizer');
let estimate = null;

function recommend(kw, phase, battery, region) {
  if (battery) return { product: 'Hybrid inverter', pick: 'Hybrid inverter', note: 'Battery storage needs a hybrid inverter. Ask us for models and specifications.' };
  if (phase === 'three') return { product: 'Three-phase on-grid inverter', pick: 'Three-phase on-grid inverter', note: 'The SI series is single phase. Ask us about options for a three-phase supply.' };
  const model = SI_MODELS.find(([, size]) => size >= kw);
  if (!model) return { product: 'Not sure yet', pick: 'Larger than one SI inverter', note: 'The SI series goes up to 6 kW. Ask us about options for this size.' };
  let note = kw < SI_MODELS[0][1] ? 'This is the smallest SI model. Ask us if you want something closer to your use.' : '';
  if (CHECK_VOLTAGE.includes(region)) note = 'The SI needs a 220/230 V single-phase supply. Voltages vary in your region, so check with us first.';
  return { product: 'SI single-phase inverter', pick: model[0], note };
}

function updateSize() {
  const usage = $('usage');
  const ok = usage.checkValidity();
  $('size-quote').hidden = !ok;
  if (!ok) {
    estimate = null;
    $('kw').textContent = '–';
    $('pick').textContent = 'Enter a monthly use between 30 and 100,000 kWh.';
    $('note').textContent = '';
    return;
  }
  const region = $('region');
  const phase = sizer.elements.phase.value;
  const battery = sizer.elements.battery.value === 'yes';
  const raw = usage.valueAsNumber / 30 / (SUN_HOURS[region.value] * SYSTEM_YIELD);
  const kw = raw < 10 ? Math.max(1, Math.ceil(raw * 2) / 2) : Math.ceil(raw);
  const { product, pick, note } = recommend(kw, phase, battery, region.value);
  $('kw').textContent = kw.toLocaleString();
  $('pick').textContent = pick;
  $('note').textContent = note;
  estimate = { product, text: `Estimated size: ${kw} kW\nSuggested: ${pick}\nRegion: ${region.selectedOptions[0].text}\nMonthly use: ${usage.value} kWh\nSupply: ${phase} phase\nBattery: ${battery ? 'yes' : 'no'}` };
}
sizer.addEventListener('input', updateSize);
sizer.addEventListener('submit', e => e.preventDefault());
updateSize();

// ---- Enquiry form ----
$('size-quote').addEventListener('click', () => {
  if (!estimate) return;
  $('topic').value = 'Quote';
  $('product').value = estimate.product;
  $('message').value = estimate.text;
});
document.addEventListener('click', e => {
  const link = e.target.closest('[data-topic], [data-product]');
  if (!link) return;
  $('topic').value = link.dataset.topic || 'Quote';
  if (link.dataset.product) $('product').value = link.dataset.product;
  if (link.dataset.message) $('message').value = link.dataset.message;
});
// No server yet, so this opens the visitor's email app. Swap for a form service or API later.
$('enquiry').addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(e.target);
  const body = [...d].map(([k, v]) => `${k}: ${v}`).join('\n');
  const subject = `${d.get('Topic')}: ${d.get('Product')} (${d.get('Country')})`;
  location.href = `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  $('form-status').textContent = `Your email app should now be open. If it isn't, write to ${SALES_EMAIL}.`;
});
