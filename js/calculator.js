/* ===== Калькулятор стоимости абонемента =====
   Цены за одно занятие по тарифам (руб.), из материалов задания:
   ┌─────────────┬────────┬───────────┬─────────┬──────────┐
   │             │ Йога   │ Стретчинг │ Джампинг│ Пилатес  │
   ├─────────────┼────────┼───────────┼─────────┼──────────┤
   │ Выгодный    │ 600    │ 500       │ 650     │ 560      │
   │ Комфортный  │ 650    │ 550       │ 700     │ 600      │
   │ Усиленный   │ 700    │ 600       │ 750     │ 660      │
   └─────────────┴────────┴───────────┴─────────┴──────────┘
*/

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('calcForm');
  if (!form) return;

  const PRICES = {
    yoga:       { economy: 600, comfort: 650, intense: 700, title: 'Йога' },
    stretching: { economy: 500, comfort: 550, intense: 600, title: 'Стретчинг' },
    jumping:    { economy: 650, comfort: 700, intense: 750, title: 'Джампинг' },
    pilates:    { economy: 560, comfort: 600, intense: 660, title: 'Пилатес' }
  };

  const TARIFFS = {
    economy: { label: 'Выгодный', format: 'групповые занятия' },
    comfort: { label: 'Комфортный', format: 'мини-группы (2–3 человека)' },
    intense: { label: 'Усиленный', format: 'персональный тренер' }
  };

  const lessonsInput = document.getElementById('lessons');
  const lessonsOut   = document.getElementById('lessonsOut');
  const sumEl        = document.getElementById('calcSum');
  const detailsEl    = document.getElementById('calcDetails');
  const bookBtn      = document.getElementById('calcBook');
  const hintEl       = document.getElementById('tariffHint');

  const money = n => n.toLocaleString('ru-RU') + ' ₽';

  function updateRangeFill() {
    const min = +lessonsInput.min, max = +lessonsInput.max, val = +lessonsInput.value;
    const pct = ((val - min) / (max - min)) * 100;
    lessonsInput.style.setProperty('--fill', pct + '%');
  }

  function readState() {
    const service = form.querySelector('input[name="service"]:checked');
    const tariff  = form.querySelector('input[name="tariff"]:checked');
    return {
      service: service ? service.value : null,
      tariff:  tariff ? tariff.value : null,
      lessons: +lessonsInput.value
    };
  }

  function calculate() {
    updateRangeFill();
    lessonsOut.textContent = lessonsInput.value;

    const { service, tariff, lessons } = readState();
    const hint = {
      economy: 'Выгодный — групповые занятия.',
      comfort: 'Комфортный — занятия в мини-группах (2–3 человека).',
      intense: 'Усиленный — индивидуальные занятия с персональным тренером.'
    };
    if (tariff && hintEl) {
      hintEl.innerHTML = '<b style="color:var(--violet)">' + TARIFFS[tariff].label + ':</b> ' + hint[tariff].split('— ')[1];
    }

    if (!service || !tariff) {
      sumEl.textContent = '—';
      detailsEl.textContent = 'Выберите услугу и тариф, чтобы увидеть расчёт.';
      return;
    }

    const price = PRICES[service][tariff];
    const total = price * lessons;

    sumEl.textContent = money(total);
    sumEl.classList.remove('bump');
    void sumEl.offsetWidth; // перезапуск анимации
    sumEl.classList.add('bump');

    detailsEl.innerHTML =
      `<b>${PRICES[service].title}</b> · тариф «${TARIFFS[tariff].label}» • ` +
      `${lessons} зан. × ${money(price)}<br><span style="opacity:.7">${TARIFFS[tariff].format}</span>`;

    bookBtn.href = 'record.html?service=' + encodeURIComponent(service) + '&tariff=' + encodeURIComponent(tariff) + '&lessons=' + lessons;
  }

  form.addEventListener('change', calculate);
  lessonsInput.addEventListener('input', calculate);

  /* Значения по умолчанию: йога + выгодный */
  const defService = form.querySelector('input[name="service"][value="yoga"]');
  const defTariff  = form.querySelector('input[name="tariff"][value="economy"]');
  if (defService) defService.checked = true;
  if (defTariff) defTariff.checked = true;

  calculate();
});
