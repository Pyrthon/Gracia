-- База данных фитнес-клуба «Грация» (SQLite)
-- Модуль 4: страница записи на пробное занятие

PRAGMA foreign_keys = ON;

-- Услуги клуба
CREATE TABLE IF NOT EXISTS services (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    code          TEXT    NOT NULL UNIQUE,   -- yoga, stretching, jumping, pilates
    title         TEXT    NOT NULL,
    price_group   INTEGER NOT NULL          -- цена группового (тариф «выгодный»)
);

-- Тарифы: выгодный / комфортный / усиленный
CREATE TABLE IF NOT EXISTS tariffs (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    code     TEXT NOT NULL UNIQUE,          -- economy, comfort, intense
    title    TEXT NOT NULL,
    format   TEXT NOT NULL
);

-- Цены: услуга × тариф
CREATE TABLE IF NOT EXISTS prices (
    service_id INTEGER NOT NULL REFERENCES services(id),
    tariff_id  INTEGER NOT NULL REFERENCES tariffs(id),
    price      INTEGER NOT NULL,
    PRIMARY KEY (service_id, tariff_id)
);

-- Тренеры
CREATE TABLE IF NOT EXISTS trainers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    fullname    TEXT NOT NULL,
    phone       TEXT,
    email       TEXT
);

-- Клиенты
CREATE TABLE IF NOT EXISTS clients (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    fullname   TEXT NOT NULL,
    phone      TEXT NOT NULL,
    email      TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Матрица «тренер — умеет оказывать услугу» (многие ко многим)
CREATE TABLE IF NOT EXISTS trainer_services (
    trainer_id INTEGER NOT NULL REFERENCES trainers(id),
    service_id INTEGER NOT NULL REFERENCES services(id),
    PRIMARY KEY (trainer_id, service_id)
);

-- Заявки на пробное занятие (главная таблица Модуля 4)
CREATE TABLE IF NOT EXISTS trial_requests (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id   INTEGER REFERENCES clients(id),
    fullname    TEXT NOT NULL,
    phone       TEXT NOT NULL,
    email       TEXT NOT NULL,
    service_id  INTEGER NOT NULL REFERENCES services(id),
    status      TEXT NOT NULL DEFAULT 'new',  -- new / confirmed / cancelled
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Индексы для частых выборок
CREATE INDEX IF NOT EXISTS idx_trial_requests_email ON trial_requests(email);
CREATE INDEX IF NOT EXISTS idx_trial_requests_service ON trial_requests(service_id);

-- Наполнение справочников
INSERT OR IGNORE INTO services (code, title, price_group) VALUES
    ('yoga', 'Йога', 600),
    ('stretching', 'Стретчинг', 500),
    ('jumping', 'Джампинг', 650),
    ('pilates', 'Пилатес', 560);

INSERT OR IGNORE INTO tariffs (code, title, format) VALUES
    ('economy', 'Выгодный', 'Групповые занятия'),
    ('comfort', 'Комфортный', 'Мини-группы (2–3 человека)'),
    ('intense', 'Усиленный', 'Индивидуальные занятия с персональным тренером');

INSERT OR IGNORE INTO prices (service_id, tariff_id, price)
SELECT s.id, t.id,
       CASE t.code
         WHEN 'economy' THEN s.price_group
         WHEN 'comfort' THEN s.price_group + (CASE s.code WHEN 'yoga' THEN 50 WHEN 'stretching' THEN 50 WHEN 'jumping' THEN 50 ELSE 40 END)
         ELSE s.price_group + (CASE s.code WHEN 'yoga' THEN 100 WHEN 'stretching' THEN 100 WHEN 'jumping' THEN 100 ELSE 100 END)
       END
FROM services s CROSS JOIN tariffs t;
