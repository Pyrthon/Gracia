"""
Фитнес-клуб «Грация» — простой backend для страницы записи на пробное занятие.
Модуль 4: приём данных формы, валидация на сервере, запись в SQLite.

Запуск:  python server.py   →  http://127.0.0.1:8000
Зависимости: только стандартная библиотека Python 3.10+
"""

import json
import os
import re
import sqlite3
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "db", "grace.db")
SCHEMA_PATH = os.path.join(BASE_DIR, "db", "schema.sql")

PHONE_RE = re.compile(r"^\+7\(\d{3}\)-\d{3}-\d{2}-\d{2}$")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-Я]{2,}$")
NAME_RE = re.compile(r"^[А-ЯЁа-яё\s\-]+$")
SERVICES = {"yoga", "stretching", "jumping", "pilates"}


def init_db() -> None:
    """Создаёт базу из схемы, если её ещё нет."""
    conn = sqlite3.connect(DB_PATH)
    with open(SCHEMA_PATH, encoding="utf-8") as f:
        conn.executescript(f.read())
    conn.commit()
    conn.close()


def validate(data: dict) -> dict:
    errors = {}

    fullname = (data.get("fullname") or "").strip()
    if not fullname:
        errors["fullname"] = "Укажите ФИО"
    elif not NAME_RE.match(fullname):
        errors["fullname"] = "ФИО может содержать только кириллицу, пробелы и дефис"
    elif len(fullname.split()) < 2:
        errors["fullname"] = "Укажите фамилию и имя"

    phone = (data.get("phone") or "").strip()
    if not phone:
        errors["phone"] = "Укажите телефон"
    elif not PHONE_RE.match(phone):
        errors["phone"] = "Формат телефона: +7(XXX)-XXX-XX-XX"

    email = (data.get("email") or "").strip().lower()
    if not email:
        errors["email"] = "Укажите email"
    elif not EMAIL_RE.match(email):
        errors["email"] = "Некорректный формат email"

    service = (data.get("service") or "").strip()
    if service not in SERVICES:
        errors["service"] = "Выберите услугу"

    if not data.get("consent"):
        errors["consent"] = "Необходимо согласие с политикой клуба"

    return errors


def save_request(data: dict) -> int:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    fullname = " ".join(data["fullname"].split())
    phone = data["phone"].strip()
    email = data["email"].strip().lower()

    cur.execute(
        "INSERT INTO clients (fullname, phone, email, created_at) VALUES (?, ?, ?, ?)",
        (fullname, phone, email, datetime.now().isoformat(timespec="seconds")),
    )
    client_id = cur.lastrowid

    cur.execute(
        "SELECT id FROM services WHERE code = ?", (data["service"],)
    )
    row = cur.fetchone()
    service_id = row[0] if row else None

    cur.execute(
        "INSERT INTO trial_requests (client_id, fullname, phone, email, service_id, status, created_at) "
        "VALUES (?, ?, ?, ?, ?, 'new', ?)",
        (client_id, fullname, phone, email, service_id, datetime.now().isoformat(timespec="seconds")),
    )
    request_id = cur.lastrowid
    conn.commit()
    conn.close()
    return request_id


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_POST(self):
        if urlparse(self.path).path != "/api/record":
            self.send_error(404, "Not Found")
            return

        length = int(self.headers.get("Content-Length", 0))
        try:
            data = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            self._json({"ok": False, "message": "Некорректный JSON"}, 400)
            return

        errors = validate(data)
        if errors:
            self._json({"ok": False, "errors": errors}, 422)
            return

        request_id = save_request(data)
        self._json({"ok": True, "id": request_id, "message": "Заявка сохранена"}, 201)

    def _json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        print("[server]", fmt % args)


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 8000))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Сайт доступен по адресу http://127.0.0.1:{port}")
    print("Ctrl+C — остановить сервер.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.shutdown()
