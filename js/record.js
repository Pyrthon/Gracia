/* ===== Запись на пробное занятие =====
   Валидация в браузере + отправка на сервер (/api/record).
   Если сервер недоступен (открыт как файл или GitHub Pages),
   заявка сохраняется в localStorage, чтобы демонстрация не ломалась.
*/

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('recordForm');
  if (!form) return;

  const DB_KEY = 'grace_db_trial_requests';
  const SERVICES = {
    yoga: 'Йога',
    stretching: 'Стретчинг',
    jumping: 'Джампинг',
    pilates: 'Пилатес'
  };

  const fields = {
    fullname: {
      el: document.getElementById('fullname'),
      err: document.getElementById('err-fullname'),
      validate: v => {
        if (!v.trim()) return 'Укажите ФИО';
        if (!/^[А-ЯЁа-яё\s-]+$/.test(v)) return 'ФИО может содержать только кириллицу, пробелы и дефис';
        if (v.trim().split(/\s+/).length < 2) return 'Укажите фамилию и имя';
        return '';
      }
    },
    phone: {
      el: document.getElementById('phone'),
      err: document.getElementById('err-phone'),
      validate: v => {
        if (!v.trim()) return 'Укажите телефон';
        if (!/^\+7\(\d{3}\)-\d{3}-\d{2}-\d{2}$/.test(v)) return 'Формат телефона: +7(XXX)-XXX-XX-XX';
        return '';
      }
    },
    email: {
      el: document.getElementById('email'),
      err: document.getElementById('err-email'),
      validate: v => {
        if (!v.trim()) return 'Укажите email';
        if (!/^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-Я]{2,}$/.test(v)) return 'Некорректный формат email';
        return '';
      }
    },
    service: {
      el: document.getElementById('service'),
      err: document.getElementById('err-service'),
      validate: v => v ? '' : 'Выберите услугу'
    }
  };

  const consent = document.getElementById('consent');
  const consentErr = document.getElementById('err-consent');
  const success = document.getElementById('success');
  const successText = document.getElementById('successText');
  const globalErr = document.getElementById('form-global');
  const submitBtn = document.getElementById('submitBtn');

  /* Предзаполнение услуги из URL (?service=yoga) */
  const preService = new URLSearchParams(location.search).get('service');
  if (preService && SERVICES[preService]) {
    document.getElementById('service').value = preService;
  }

  /* Маска телефона: всегда +7(XXX)-XXX-XX-XX */
  const phoneEl = document.getElementById('phone');
  phoneEl.addEventListener('input', () => {
    let digits = phoneEl.value.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (!digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);

    let out = '+7';
    if (digits.length > 1) out += '(' + digits.slice(1, 4);
    if (digits.length >= 5) out += ')-' + digits.slice(4, 7);
    if (digits.length >= 8) out += '-' + digits.slice(7, 9);
    if (digits.length >= 10) out += '-' + digits.slice(9, 11);
    phoneEl.value = digits.length === 1 ? '+7(' : out;
  });
  phoneEl.addEventListener('focus', () => {
    if (!phoneEl.value) phoneEl.value = '+7(';
  });

  /* ФИО: только кириллица, пробел, дефис */
  document.getElementById('fullname').addEventListener('input', e => {
    e.target.value = e.target.value.replace(/[^А-ЯЁа-яё\s-]/g, '');
  });

  function checkField(name) {
    const f = fields[name];
    const msg = f.validate(f.el.value);
    f.el.classList.toggle('is-invalid', !!msg);
    f.el.classList.toggle('is-valid', !msg && !!f.el.value.trim());
    f.err.textContent = msg;
    f.err.classList.toggle('show', !!msg);
    return !msg;
  }

  Object.keys(fields).forEach(name => {
    const f = fields[name];
    f.el.addEventListener('blur', () => { if (f.el.value) checkField(name); });
    f.el.addEventListener('input', () => {
      if (f.el.classList.contains('is-invalid')) checkField(name);
    });
    f.el.addEventListener('change', () => checkField(name));
  });

  consent.addEventListener('change', () => {
    consentErr.classList.toggle('show', !consent.checked);
    consentErr.textContent = 'Необходимо согласие с политикой клуба';
  });

  /* --- Отправка в базу через API --- */
  async function saveRequest(record) {
    const res = await fetch('/api/record', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...record, consent: true })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  /* --- Резервное сохранение (демо без сервера) --- */
  function saveLocal(record) {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(DB_KEY) || '[]');
      if (!Array.isArray(list)) list = [];
    } catch (e) { list = []; }
    const nextId = list.length ? Math.max(...list.map(r => r.id || 0)) + 1 : 1;
    list.push({ id: nextId, ...record });
    localStorage.setItem(DB_KEY, JSON.stringify(list));
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    globalErr.classList.remove('show');

    let ok = true;
    Object.keys(fields).forEach(name => { if (!checkField(name)) ok = false; });

    if (!consent.checked) {
      consentErr.textContent = 'Необходимо согласие с политикой клуба';
      consentErr.classList.add('show');
      ok = false;
    } else {
      consentErr.classList.remove('show');
    }

    if (!ok) {
      const firstInvalid = form.querySelector('.is-invalid');
      firstInvalid ? firstInvalid.focus() : consent.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправляем…';

    const record = {
      fullname: fields.fullname.el.value.trim().replace(/\s+/g, ' '),
      phone: fields.phone.el.value,
      email: fields.email.el.value.trim().toLowerCase(),
      service: fields.service.el.value
    };

    const finish = () => {
      form.style.display = 'none';
      successText.textContent =
        'Спасибо, ' + record.fullname.split(' ')[0] +
        '! Вы записаны на пробное занятие «' + SERVICES[record.service] +
        '». Администратор свяжется с вами в ближайшее время.';
      success.classList.add('show');
      success.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    try {
      await saveRequest(record);
      finish();
    } catch (err) {
      /* сервер недоступен → демо-режим */
      try {
        saveLocal({ ...record, created_at: new Date().toISOString() });
        finish();
      } catch (e2) {
        globalErr.textContent = 'Не удалось сохранить заявку. Попробуйте позже.';
        globalErr.classList.add('show');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Записаться';
      }
    }
  });
});
