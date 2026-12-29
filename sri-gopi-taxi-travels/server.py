#!/usr/bin/env python3
"""
Sri Gopi Taxi Travels — Full-Stack Booking Server & SQLite3 REST API
Zero external dependencies required (uses Python 3 standard library only).

Run:
    python server.py
Then open:
    http://localhost:8000        (Public Website)
    http://localhost:8000/admin  (Admin Dashboard)
"""

from __future__ import annotations

import csv
import hashlib
import hmac
import io
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import string
import urllib.parse
from datetime import datetime, timedelta, timezone
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "sri_gopi_taxi.db"

HOST = os.environ.get("HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "8000"))

VALID_STATUSES = ("New", "Pending", "Confirmed", "Completed", "Cancelled")
VALID_SERVICES = ("Local", "Outstation", "One Way", "Round Trip", "Airport", "Corporate")
VALID_VEHICLES = ("Sedan", "SUV", "Innova", "Ertiga", "Tempo Traveller", "Mini Bus")
VALID_DRIVER_STATUSES = ("Available", "On Trip", "Off Duty")
VALID_OWNER_STATUSES = ("Active", "Inactive")

AP_CITIES = [
    {"en": "Rajanagaram", "te": "రాజానగరం", "lat": 17.0819, "lng": 81.8943, "hub": True},
    {"en": "Rajahmundry", "te": "రాజమండ్రి", "lat": 17.0005, "lng": 81.8040},
    {"en": "Visakhapatnam", "te": "విశాఖపట్నం", "lat": 17.6868, "lng": 83.2185},
    {"en": "Vijayawada", "te": "విజయవాడ", "lat": 16.5062, "lng": 80.6480},
    {"en": "Tirupati", "te": "తిరుపతి", "lat": 13.6288, "lng": 79.4192},
    {"en": "Kakinada", "te": "కాకినాడ", "lat": 16.9891, "lng": 82.2475},
    {"en": "Guntur", "te": "గుంటూరు", "lat": 16.3067, "lng": 80.4365},
    {"en": "Nellore", "te": "నెల్లూరు", "lat": 14.4426, "lng": 79.9865},
    {"en": "Kurnool", "te": "కర్నూలు", "lat": 15.8281, "lng": 78.0373},
    {"en": "Anantapur", "te": "అనంతపురం", "lat": 14.6819, "lng": 77.6006},
    {"en": "Kadapa", "te": "కడప", "lat": 14.4673, "lng": 78.8242},
    {"en": "Ongole", "te": "ఒంగోలు", "lat": 15.5057, "lng": 80.0499},
    {"en": "Eluru", "te": "ఏలూరు", "lat": 16.7107, "lng": 81.0952},
    {"en": "Amaravati", "te": "అమరావతి", "lat": 16.5131, "lng": 80.5165},
    {"en": "Vizianagaram", "te": "విజయనగరం", "lat": 18.1067, "lng": 83.3956},
    {"en": "Srikakulam", "te": "శ్రీకాకుళం", "lat": 18.2949, "lng": 83.8938},
    {"en": "Bhimavaram", "te": "భీమవరం", "lat": 16.5449, "lng": 81.5212},
    {"en": "Chittoor", "te": "చిత్తూరు", "lat": 13.2172, "lng": 79.1003},
]

POPULAR_ROUTES = [
    {"from_en": "Rajanagaram", "to_en": "Visakhapatnam", "from_te": "రాజానగరం", "to_te": "విశాఖపట్నం", "km": 195, "duration": "3.5 hrs", "sedan_est": 2730},
    {"from_en": "Rajanagaram", "to_en": "Vijayawada", "from_te": "రాజానగరం", "to_te": "విజయవాడ", "km": 165, "duration": "3.0 hrs", "sedan_est": 2310},
    {"from_en": "Rajanagaram", "to_en": "Tirupati", "from_te": "రాజానగరం", "to_te": "తిరుపతి", "km": 540, "duration": "9.0 hrs", "sedan_est": 7560},
    {"from_en": "Rajanagaram", "to_en": "Kakinada", "from_te": "రాజానగరం", "to_te": "కాకినాడ", "km": 55, "duration": "1.2 hrs", "sedan_est": 1100},
    {"from_en": "Rajahmundry", "to_en": "Annavaram", "from_te": "రాజమండ్రి", "to_te": "అన్నవరం", "km": 85, "duration": "1.8 hrs", "sedan_est": 1450},
    {"from_en": "Vijayawada", "to_en": "Tirupati", "from_te": "విజయవాడ", "to_te": "తిరుపతి", "km": 410, "duration": "7.0 hrs", "sedan_est": 5740},
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def hash_password(password: str, salt: str | None = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2${salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt, hex_hash = stored.split("$", 2)
        if scheme != "pbkdf2":
            return False
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000).hex()
        return hmac.compare_digest(candidate, hex_hash)
    except Exception:
        return False


def get_db() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def generate_unique_booking_id(conn: sqlite3.Connection) -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    date_part = datetime.now().strftime("%y%m%d")
    for _ in range(40):
        suffix = "".join(secrets.choice(alphabet) for _ in range(4))
        bid = f"SGT-{date_part}-{suffix}"
        exists = conn.execute("SELECT 1 FROM bookings WHERE booking_id = ?", (bid,)).fetchone()
        if not exists:
            return bid
    return f"SGT-{secrets.token_hex(4).upper()}"


def normalize_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    return digits


def mask_phone(phone: str) -> str:
    digits = normalize_phone(phone)
    if len(digits) >= 4:
        return "*" * max(0, len(digits) - 4) + digits[-4:]
    return "****"


def estimate_fare(conn: sqlite3.Connection, service_type: str, vehicle_category: str, pickup: str, drop: str) -> int:
    row = conn.execute(
        "SELECT rate_per_km, min_km_day, local_8hr_rate FROM fleet_rates WHERE category = ?",
        (vehicle_category,),
    ).fetchone()
    if not row:
        return 0
    rate_km = int(row["rate_per_km"])
    min_km = int(row["min_km_day"])
    local_8hr = int(row["local_8hr_rate"])

    p_low = (pickup or "").lower()
    d_low = (drop or "").lower()

    if service_type == "Local":
        return local_8hr
    if service_type == "Airport":
        return max(int(local_8hr * 0.65), rate_km * 45)
    if service_type == "Corporate":
        return local_8hr + 400

    # Match popular routes for realistic estimate
    matched_km = None
    for rt in POPULAR_ROUTES:
        f_en = rt["from_en"].lower()
        t_en = rt["to_en"].lower()
        if (f_en in p_low and t_en in d_low) or (t_en in p_low and f_en in d_low):
            matched_km = rt["km"]
            break

    if matched_km is not None:
        if service_type == "Round Trip":
            return max(matched_km * 2, min_km) * rate_km
        return max(matched_km, 100) * rate_km

    if service_type == "Round Trip":
        return min_km * rate_km
    return max(min_km * rate_km // 2, local_8hr)


def build_whatsapp_url(number: str, booking: dict, lang: str = "en") -> str:
    clean_num = re.sub(r"\D", "", number or "919849665410")
    if len(clean_num) == 10:
        clean_num = "91" + clean_num
    if lang == "te":
        msg = (
            f"నమస్కారం శ్రీ గోపి టాక్సీ ట్రావెల్స్!\n"
            f"కొత్త టాక్సీ బుకింగ్ అభ్యర్థన:\n"
            f"బుకింగ్ ID: {booking['booking_id']}\n"
            f"పేరు: {booking.get('customer_name') or '-'}\n"
            f"మొబైల్: {booking['mobile']}\n"
            f"సర్వీస్: {booking['service_type']}\n"
            f"వాహనం: {booking['vehicle_category']}\n"
            f"పికప్: {booking['pickup_location']}\n"
            f"డ్రాప్: {booking['drop_location']}\n"
            f"తేదీ: {booking['journey_date']} | సమయం: {booking['journey_time']}\n"
            f"దయచేసి నిర్ధారించండి."
        )
    else:
        msg = (
            f"Hello Sri Gopi Taxi Travels!\n"
            f"New Taxi Booking Request:\n"
            f"Booking ID: {booking['booking_id']}\n"
            f"Name: {booking.get('customer_name') or '-'}\n"
            f"Mobile: {booking['mobile']}\n"
            f"Service: {booking['service_type']}\n"
            f"Vehicle: {booking['vehicle_category']}\n"
            f"Pickup: {booking['pickup_location']}\n"
            f"Drop: {booking['drop_location']}\n"
            f"Date: {booking['journey_date']} | Time: {booking['journey_time']}\n"
            f"Please confirm availability."
        )
    return f"https://wa.me/{clean_num}?text={urllib.parse.quote(msg)}"


def init_db() -> None:
    conn = get_db()
    with conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                full_name TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'admin',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                admin_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS car_owners (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                alt_phone TEXT DEFAULT '',
                city TEXT NOT NULL DEFAULT 'Rajanagaram',
                vehicle_model TEXT NOT NULL,
                vehicle_reg_no TEXT NOT NULL,
                vehicle_category TEXT NOT NULL,
                commission_pct REAL NOT NULL DEFAULT 10.0,
                status TEXT NOT NULL DEFAULT 'Active',
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS drivers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                license_no TEXT DEFAULT '',
                city TEXT NOT NULL DEFAULT 'Rajanagaram',
                experience_years INTEGER NOT NULL DEFAULT 5,
                owner_id INTEGER,
                status TEXT NOT NULL DEFAULT 'Available',
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES car_owners(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                booking_id TEXT NOT NULL UNIQUE,
                customer_name TEXT DEFAULT '',
                mobile TEXT NOT NULL,
                pickup_location TEXT NOT NULL,
                drop_location TEXT NOT NULL,
                journey_date TEXT NOT NULL,
                journey_time TEXT NOT NULL,
                service_type TEXT NOT NULL,
                vehicle_category TEXT NOT NULL,
                passengers INTEGER NOT NULL DEFAULT 4,
                notes TEXT DEFAULT '',
                estimated_fare INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'New',
                owner_id INTEGER,
                driver_id INTEGER,
                vehicle_reg_no TEXT DEFAULT '',
                admin_notes TEXT DEFAULT '',
                source TEXT NOT NULL DEFAULT 'Website',
                language TEXT NOT NULL DEFAULT 'en',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner_id) REFERENCES car_owners(id) ON DELETE SET NULL,
                FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS fleet_rates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT NOT NULL UNIQUE,
                display_name_en TEXT NOT NULL,
                display_name_te TEXT NOT NULL,
                models TEXT NOT NULL,
                seats TEXT NOT NULL,
                bags TEXT NOT NULL,
                ac INTEGER NOT NULL DEFAULT 1,
                rate_per_km INTEGER NOT NULL,
                min_km_day INTEGER NOT NULL,
                local_8hr_rate INTEGER NOT NULL,
                image_url TEXT NOT NULL,
                description_en TEXT NOT NULL,
                description_te TEXT NOT NULL,
                available INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                city TEXT NOT NULL,
                rating INTEGER NOT NULL DEFAULT 5,
                comment_en TEXT NOT NULL,
                comment_te TEXT NOT NULL,
                avatar_url TEXT DEFAULT '',
                approved INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )

        # Seed default admin
        if conn.execute("SELECT COUNT(*) FROM admins").fetchone()[0] == 0:
            conn.execute(
                "INSERT INTO admins (username, password_hash, full_name, role, created_at) VALUES (?, ?, ?, ?, ?)",
                ("admin", hash_password("Gopi@2026"), "Sri Gopi Travels Admin", "owner", utc_now_iso()),
            )

        # Seed default settings
        default_settings = {
            "brand_name": "Sri Gopi Taxi Travels",
            "brand_name_te": "శ్రీ గోపి టాక్సీ ట్రావెల్స్",
            "phone_display": "98496 65410",
            "phone_raw": "+919849665410",
            "whatsapp_number": "919849665410",
            "email": "srigopitaxitravels@gmail.com",
            "address_en": "Rajanagaram, East Godavari, Andhra Pradesh - 533294",
            "address_te": "రాజానగరం, తూర్పు గోదావరి, ఆంధ్రప్రదేశ్ - 533294",
            "coverage_en": "All Andhra Pradesh Taxi Booking Network",
            "coverage_te": "సంపూర్ణ ఆంధ్రప్రదేశ్ టాక్సీ బుకింగ్ నెట్‌వర్క్",
            "maps_embed_url": "https://maps.google.com/maps?q=Rajanagaram,+Andhra+Pradesh+533294&t=&z=12&ie=UTF8&iwloc=&output=embed",
            "maps_link": "https://www.google.com/maps/search/?api=1&query=Rajanagaram,+Andhra+Pradesh+533294",
        }
        for k, v in default_settings.items():
            conn.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

        # Seed fleet rates (all 6 required categories)
        if conn.execute("SELECT COUNT(*) FROM fleet_rates").fetchone()[0] == 0:
            fleet_seed = [
                ("Sedan", "Sedan (Dzire, Etios)", "సెడాన్ (డిజైర్, ఇటియోస్)", "Maruti Dzire / Toyota Etios / Aura", "4+1", "3 Bags", 1, 14, 250, 2200, "/images/fleet-sedan.jpg", "Best for solo, couple, airport & quick one-way city trips across AP.", "ఒంటరి, జంట, ఎయిర్‌పోర్ట్ మరియు వన్-వే ప్రయాణాలకు అత్యుత్తమ ఎంపిక."),
                ("SUV", "SUV (Scorpio, XUV)", "ఎస్‌యూవీ (స్కార్పియో, ఎక్స్‌యూవీ)", "Mahindra XUV700 / Scorpio / Innova Hycross", "6+1", "4 Bags", 1, 19, 250, 3200, "/images/fleet-suv.jpg", "High-clearance comfort for highways, hills, and executive family travel.", "హైవేలు, కొండ ప్రాంతాలు మరియు కుటుంబ ప్రయాణాలకు సౌకర్యవంతమైన SUV."),
                ("Innova", "Toyota Innova Crysta", "టొయోటా ఇన్నోవా క్రిస్టా", "Innova Crysta / Innova Touring Sport", "7+1", "5 Bags", 1, 20, 300, 3500, "/images/fleet-innova.jpg", "Premium captain-seat luxury ideal for Tirupati, Visakhapatnam & corporate travel.", "తిరుపతి, విశాఖపట్నం మరియు కార్పొరేట్ ప్రయాణాలకు ప్రీమియం క్యాప్టెన్-సీట్ లగ్జరీ."),
                ("Ertiga", "Maruti Ertiga (7-Seater)", "మారుతి ఎర్టిగా (7 సీటర్)", "Maruti Suzuki Ertiga / XL6", "6+1", "4 Bags", 1, 17, 250, 2800, "/images/fleet-ertiga.jpg", "Budget-friendly spacious AC MPV perfect for mid-size families and pilgrimages.", "కుటుంబ మరియు పుణ్యక్షేత్ర యాత్రలకు సరసమైన ధరలో విశాలమైన AC వాహనం."),
                ("Tempo Traveller", "Tempo Traveller (12–17 Seater)", "టెంపో ట్రావెలర్ (12–17 సీటర్)", "Force Urbania / AC Tempo Traveller", "12–17", "12 Bags", 1, 28, 300, 5200, "/images/fleet-tempo.jpg", "Push-back seats & dual AC for group pilgrimages, weddings & AP tour packages.", "గ్రూప్ యాత్రలు, వివాహాలు మరియు AP టూర్ ప్యాకేజీలకు పుష్-బ్యాక్ సీట్ల AC వ్యాన్."),
                ("Mini Bus", "AC Mini Bus (20–28 Seater)", "AC మినీ బస్ (20–28 సీటర్)", "BharatBenz / Force Luxury Mini Coach", "20–28", "20 Bags", 1, 38, 300, 7800, "/images/fleet-minibus.jpg", "Spacious luxury coach for corporate outings, marriage parties & college tours.", "కార్పొరేట్ ట్రిప్పులు, పెళ్లి బృందాలు మరియు పెద్ద గ్రూప్ ప్రయాణాలకు లగ్జరీ కోచ్."),
            ]
            conn.executemany(
                """INSERT INTO fleet_rates
                (category, display_name_en, display_name_te, models, seats, bags, ac,
                 rate_per_km, min_km_day, local_8hr_rate, image_url, description_en, description_te)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                fleet_seed,
            )

        # Seed attached car owners
        if conn.execute("SELECT COUNT(*) FROM car_owners").fetchone()[0] == 0:
            now = utc_now_iso()
            owners_seed = [
                ("Venkateswara Rao", "9848011223", "9440111223", "Rajanagaram", "Toyota Innova Crysta", "AP 39 TK 4512", "Innova", 10.0, "Active", "Attached flagship vehicle, Tirupati specialist", now),
                ("Srinivas Reddy", "9848522334", "", "Rajahmundry", "Maruti Swift Dzire", "AP 39 UV 7890", "Sedan", 12.0, "Active", "Available for airport & one-way drops", now),
                ("Lakshmi Narayana", "9701233445", "", "Vijayawada", "Maruti Ertiga VXi", "AP 16 TV 2345", "Ertiga", 10.0, "Active", "Vijayawada-Guntur-Rajahmundry route", now),
                ("Padma Kumar", "9949044556", "", "Visakhapatnam", "Force Tempo Traveller 17S", "AP 31 TT 8810", "Tempo Traveller", 8.0, "Active", "Group tours & Araku/Tirupati packages", now),
                ("Subba Rao G", "9866055667", "", "Kakinada", "Mahindra XUV700", "AP 39 AX 9090", "SUV", 10.0, "Active", "Corporate executive vehicle", now),
                ("Nageswara Rao", "9490066778", "", "Rajanagaram", "AC Mini Bus 22S", "AP 39 MB 5566", "Mini Bus", 8.0, "Active", "Marriage parties & temple group tours", now),
            ]
            conn.executemany(
                """INSERT INTO car_owners
                (name, phone, alt_phone, city, vehicle_model, vehicle_reg_no, vehicle_category,
                 commission_pct, status, notes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                owners_seed,
            )

        # Seed drivers
        if conn.execute("SELECT COUNT(*) FROM drivers").fetchone()[0] == 0:
            now = utc_now_iso()
            drivers_seed = [
                ("Raju Babu", "9848112201", "AP39-2016-0045123", "Rajanagaram", 9, 1, "On Trip", "Fluent Telugu, English & Hindi", now),
                ("Mahesh Kumar", "9848112202", "AP39-2018-0098412", "Rajahmundry", 7, 2, "Available", "Highway & airport punctual driver", now),
                ("Prasad K", "9848112203", "AP16-2015-0033441", "Vijayawada", 11, 3, "Available", "Knows all Tirupati ghat roads", now),
                ("Suresh Naidu", "9848112204", "AP31-2014-0077882", "Visakhapatnam", 12, 4, "Available", "Heavy & Tempo badge holder", now),
                ("Kiran Reddy", "9848112205", "AP39-2019-0061239", "Kakinada", 6, 5, "Available", "Uniformed corporate chauffeur", now),
                ("Apparao M", "9848112206", "AP39-2012-0011229", "Rajanagaram", 14, 6, "Available", "PSV badge for 28-seat mini bus", now),
            ]
            conn.executemany(
                """INSERT INTO drivers
                (name, phone, license_no, city, experience_years, owner_id, status, notes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                drivers_seed,
            )

        # Seed sample customer bookings across all 5 statuses
        if conn.execute("SELECT COUNT(*) FROM bookings").fetchone()[0] == 0:
            now = utc_now_iso()
            today = datetime.now()
            d0 = today.strftime("%Y-%m-%d")
            d1 = (today + timedelta(days=1)).strftime("%Y-%m-%d")
            d2 = (today + timedelta(days=2)).strftime("%Y-%m-%d")
            d_prev = (today - timedelta(days=2)).strftime("%Y-%m-%d")
            bookings_seed = [
                ("SGT-261229-R4K8", "Ramesh Babu", "9849123456", "Rajanagaram", "Tirupati", d1, "05:30", "Round Trip", "Innova", 6, "Early morning darshan pickup", 21600, "Confirmed", 1, 1, "AP 39 TK 4512", "Driver briefed, advance ₹2000 received", "Website", "en", now, now),
                ("SGT-261229-M2P5", "Anitha Devi", "9701456789", "Rajahmundry Airport", "Kakinada", d0, "14:00", "Airport", "Sedan", 3, "IndiGo flight arrival 1:45 PM", 1430, "Pending", 2, None, "", "Confirming flight timing with customer", "Website", "te", now, now),
                ("SGT-261229-V9T3", "Karthik Varma", "9440987654", "Vijayawada", "Visakhapatnam", d2, "07:00", "One Way", "Ertiga", 5, "Family drop near Beach Road", 5950, "New", None, None, "", "", "Website", "en", now, now),
                ("SGT-261227-A1C7", "TechNova Solutions", "9949112233", "Rajanagaram", "Rajahmundry Industrial Park", d_prev, "09:00", "Corporate", "SUV", 4, "Monthly executive visit", 3600, "Completed", 5, 5, "AP 39 AX 9090", "Invoice sent via email", "Phone", "en", now, now),
                ("SGT-261228-B6D2", "Sai Krishna", "9866778899", "Kakinada", "Annavaram", d0, "08:00", "Round Trip", "Tempo Traveller", 14, "Postponed due to schedule change", 8400, "Cancelled", None, None, "", "Customer rescheduled to next month", "WhatsApp", "te", now, now),
                ("SGT-261229-H7N4", "Sujatha Rao", "9490223344", "Rajanagaram", "Vijayawada", d0, "10:30", "Outstation", "Mini Bus", 22, "Wedding guests transport", 11400, "New", None, None, "", "", "Website", "en", now, now),
            ]
            conn.executemany(
                """INSERT INTO bookings
                (booking_id, customer_name, mobile, pickup_location, drop_location, journey_date, journey_time,
                 service_type, vehicle_category, passengers, notes, estimated_fare, status,
                 owner_id, driver_id, vehicle_reg_no, admin_notes, source, language, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                bookings_seed,
            )

        # Seed customer reviews
        if conn.execute("SELECT COUNT(*) FROM reviews").fetchone()[0] == 0:
            now = utc_now_iso()
            reviews_seed = [
                ("Ramesh", "Rajahmundry", 5, "Excellent service! Very punctual and comfortable journey. Highly recommended!", "అద్భుతమైన సర్వీస్! సమయపాలన మరియు చాలా సౌకర్యవంతమైన ప్రయాణం. తప్పకుండా సిఫార్సు చేస్తాను!", "/images/customer-ramesh.jpg", 1, now),
                ("Sravani Reddy", "Vijayawada", 5, "Booked an Innova Crysta from Vijayawada to Tirupati. Clean car, polite driver, and completely transparent pricing.", "విజయవాడ నుండి తిరుపతికి ఇన్నోవా క్రిస్టా బుక్ చేసాము. శుభ్రమైన కారు, మర్యాదగల డ్రైవర్, పారదర్శక ధర.", "", 1, now),
                ("Venkat Rao", "Visakhapatnam", 5, "We hired a 17-seater Tempo Traveller for our family AP temple tour. Hassle-free booking via WhatsApp with instant Booking ID!", "మా కుటుంబ AP ఆలయ యాత్రకు టెంపో ట్రావెలర్ తీసుకున్నాము. WhatsApp ద్వారా తక్షణ బుకింగ్ ID లభించింది!", "", 1, now),
            ]
            conn.executemany(
                """INSERT INTO reviews
                (customer_name, city, rating, comment_en, comment_te, avatar_url, approved, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                reviews_seed,
            )
    conn.close()


def fetch_booking_joined(conn: sqlite3.Connection, row_id: int | None = None, booking_id: str | None = None):
    base = """
        SELECT b.*,
               o.name AS owner_name, o.phone AS owner_phone, o.vehicle_model AS owner_vehicle_model,
               o.vehicle_reg_no AS owner_vehicle_reg_no,
               d.name AS driver_name, d.phone AS driver_phone, d.license_no AS driver_license_no
        FROM bookings b
        LEFT JOIN car_owners o ON b.owner_id = o.id
        LEFT JOIN drivers d ON b.driver_id = d.id
    """
    if row_id is not None:
        return conn.execute(base + " WHERE b.id = ?", (row_id,)).fetchone()
    if booking_id is not None:
        return conn.execute(base + " WHERE UPPER(b.booking_id) = UPPER(?)", (booking_id,)).fetchone()
    return None


class AppHandler(BaseHTTPRequestHandler):
    server_version = "SriGopiTaxi/1.0"

    def log_message(self, fmt: str, *args) -> None:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {self.address_string()} - {fmt % args}")

    # --- Helpers ---
    def send_json(self, payload, status: int = 200, extra_headers: dict | None = None) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > 2_000_000:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def get_session_token(self) -> str | None:
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        raw_cookie = self.headers.get("Cookie", "")
        if raw_cookie:
            c = cookies.SimpleCookie()
            try:
                c.load(raw_cookie)
                if "sgt_session" in c:
                    return c["sgt_session"].value
            except Exception:
                pass
        return None

    def require_admin(self, conn: sqlite3.Connection):
        token = self.get_session_token()
        if not token:
            self.send_json({"error": "Authentication required"}, 401)
            return None
        row = conn.execute(
            """SELECT a.id, a.username, a.full_name, a.role, s.expires_at
               FROM sessions s JOIN admins a ON s.admin_id = a.id
               WHERE s.token = ?""",
            (token,),
        ).fetchone()
        if not row:
            self.send_json({"error": "Invalid or expired session"}, 401)
            return None
        if row["expires_at"] < utc_now_iso():
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
            self.send_json({"error": "Session expired"}, 401)
            return None
        return dict(row)

    def get_settings_dict(self, conn: sqlite3.Connection) -> dict:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        return {r["key"]: r["value"] for r in rows}

    # --- Routing ---
    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path.startswith("/api/"):
            self.handle_api_get(path, qs)
            return

        # Clean page routes
        if path == "/admin/":
            self.send_response(302)
            self.send_header("Location", "/admin")
            self.end_headers()
            return
        if path == "/admin":
            self.serve_static("admin.html")
            return
        if path in ("/", "/index.html"):
            self.serve_static("index.html")
            return

        rel = path.lstrip("/")
        self.serve_static(rel)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        self.handle_api_post(parsed.path)

    def do_PATCH(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        self.handle_api_patch(parsed.path)

    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        self.handle_api_patch(parsed.path)

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        self.handle_api_delete(parsed.path)

    def serve_static(self, rel_path: str) -> None:
        target = (PUBLIC_DIR / rel_path).resolve()
        try:
            target.relative_to(PUBLIC_DIR.resolve())
        except ValueError:
            self.send_json({"error": "Forbidden"}, 403)
            return
        if not target.is_file():
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(b"<h1>404 Not Found</h1><p><a href='/'>Go to Sri Gopi Taxi Travels</a></p>")
            return

        mime, _ = mimetypes.guess_type(str(target))
        if not mime:
            mime = "application/octet-stream"
        if mime.startswith("text/") or mime in ("application/javascript", "application/json", "application/xml"):
            mime += "; charset=utf-8"

        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "public, max-age=300" if "/images/" in self.path else "no-cache")
        self.end_headers()
        self.wfile.write(data)

    # --- GET API ---
    def handle_api_get(self, path: str, qs: dict) -> None:
        conn = get_db()
        try:
            if path == "/api/config":
                settings = self.get_settings_dict(conn)
                fleet = [dict(r) for r in conn.execute("SELECT * FROM fleet_rates ORDER BY id").fetchall()]
                reviews = [dict(r) for r in conn.execute("SELECT * FROM reviews WHERE approved = 1 ORDER BY id").fetchall()]
                self.send_json({
                    "settings": settings,
                    "fleet": fleet,
                    "reviews": reviews,
                    "cities": AP_CITIES,
                    "routes": POPULAR_ROUTES,
                    "services": list(VALID_SERVICES),
                    "vehicles": list(VALID_VEHICLES),
                    "statuses": list(VALID_STATUSES),
                })
                return

            m = re.match(r"^/api/bookings/track/([A-Za-z0-9\-]+)$", path)
            if m:
                bid = m.group(1).strip().upper()
                row = fetch_booking_joined(conn, booking_id=bid)
                if not row:
                    self.send_json({"error": "No booking found with this Booking ID"}, 404)
                    return
                data = {
                    "booking_id": row["booking_id"],
                    "status": row["status"],
                    "customer_name": row["customer_name"],
                    "mobile_masked": mask_phone(row["mobile"]),
                    "pickup_location": row["pickup_location"],
                    "drop_location": row["drop_location"],
                    "journey_date": row["journey_date"],
                    "journey_time": row["journey_time"],
                    "service_type": row["service_type"],
                    "vehicle_category": row["vehicle_category"],
                    "passengers": row["passengers"],
                    "estimated_fare": row["estimated_fare"],
                    "vehicle_reg_no": row["vehicle_reg_no"] or row["owner_vehicle_reg_no"] or "",
                    "driver_name": row["driver_name"] if row["status"] in ("Confirmed", "Completed") else None,
                    "driver_phone": row["driver_phone"] if row["status"] in ("Confirmed", "Completed") else None,
                    "updated_at": row["updated_at"],
                }
                self.send_json(data)
                return

            if path == "/api/admin/me":
                admin = self.require_admin(conn)
                if admin:
                    self.send_json({"admin": admin})
                return

            if path == "/api/admin/stats":
                if not self.require_admin(conn):
                    return
                today_str = datetime.now().strftime("%Y-%m-%d")
                counts = {s: 0 for s in VALID_STATUSES}
                for r in conn.execute("SELECT status, COUNT(*) AS cnt FROM bookings GROUP BY status").fetchall():
                    if r["status"] in counts:
                        counts[r["status"]] = r["cnt"]
                total = sum(counts.values())
                today_pickups = conn.execute("SELECT COUNT(*) FROM bookings WHERE journey_date = ? AND status != 'Cancelled'", (today_str,)).fetchone()[0]
                revenue_completed = conn.execute("SELECT COALESCE(SUM(estimated_fare), 0) FROM bookings WHERE status IN ('Confirmed', 'Completed')").fetchone()[0]
                active_owners = conn.execute("SELECT COUNT(*) FROM car_owners WHERE status = 'Active'").fetchone()[0]
                available_drivers = conn.execute("SELECT COUNT(*) FROM drivers WHERE status = 'Available'").fetchone()[0]
                total_drivers = conn.execute("SELECT COUNT(*) FROM drivers").fetchone()[0]
                pending_reviews = conn.execute("SELECT COUNT(*) FROM reviews WHERE approved = 0").fetchone()[0]
                self.send_json({
                    "total_bookings": total,
                    "status_counts": counts,
                    "today_pickups": today_pickups,
                    "projected_revenue": revenue_completed,
                    "active_owners": active_owners,
                    "available_drivers": available_drivers,
                    "total_drivers": total_drivers,
                    "pending_reviews": pending_reviews,
                })
                return

            if path == "/api/admin/bookings/export":
                if not self.require_admin(conn):
                    return
                rows = self._query_admin_bookings(conn, qs)
                out = io.StringIO()
                writer = csv.writer(out)
                writer.writerow([
                    "Booking ID", "Status", "Customer Name", "Mobile", "Service Type",
                    "Vehicle Category", "Pickup", "Drop", "Date", "Time", "Passengers",
                    "Est Fare (INR)", "Car Owner", "Owner Phone", "Driver", "Driver Phone",
                    "Vehicle Reg No", "Source", "Admin Notes", "Created At"
                ])
                for r in rows:
                    writer.writerow([
                        r["booking_id"], r["status"], r["customer_name"], r["mobile"],
                        r["service_type"], r["vehicle_category"], r["pickup_location"],
                        r["drop_location"], r["journey_date"], r["journey_time"], r["passengers"],
                        r["estimated_fare"], r.get("owner_name") or "", r.get("owner_phone") or "",
                        r.get("driver_name") or "", r.get("driver_phone") or "",
                        r.get("vehicle_reg_no") or r.get("owner_vehicle_reg_no") or "",
                        r["source"], r["admin_notes"], r["created_at"],
                    ])
                csv_bytes = out.getvalue().encode("utf-8-sig")
                self.send_response(200)
                self.send_header("Content-Type", "text/csv; charset=utf-8")
                self.send_header("Content-Disposition", 'attachment; filename="sri-gopi-bookings.csv"')
                self.send_header("Content-Length", str(len(csv_bytes)))
                self.end_headers()
                self.wfile.write(csv_bytes)
                return

            if path == "/api/admin/bookings":
                if not self.require_admin(conn):
                    return
                rows = self._query_admin_bookings(conn, qs)
                self.send_json({"bookings": rows})
                return

            m = re.match(r"^/api/admin/bookings/(\d+)$", path)
            if m:
                if not self.require_admin(conn):
                    return
                row = fetch_booking_joined(conn, row_id=int(m.group(1)))
                if not row:
                    self.send_json({"error": "Booking not found"}, 404)
                    return
                self.send_json({"booking": dict(row)})
                return

            if path == "/api/admin/owners":
                if not self.require_admin(conn):
                    return
                rows = [dict(r) for r in conn.execute(
                    """SELECT o.*,
                       (SELECT COUNT(*) FROM bookings b WHERE b.owner_id = o.id) AS trips_count
                       FROM car_owners o ORDER BY o.id DESC"""
                ).fetchall()]
                self.send_json({"owners": rows})
                return

            if path == "/api/admin/drivers":
                if not self.require_admin(conn):
                    return
                rows = [dict(r) for r in conn.execute(
                    """SELECT d.*, o.name AS owner_name, o.vehicle_reg_no AS owner_vehicle_reg_no,
                       (SELECT COUNT(*) FROM bookings b WHERE b.driver_id = d.id) AS trips_count
                       FROM drivers d LEFT JOIN car_owners o ON d.owner_id = o.id
                       ORDER BY d.id DESC"""
                ).fetchall()]
                self.send_json({"drivers": rows})
                return

            if path == "/api/admin/fleet":
                if not self.require_admin(conn):
                    return
                rows = [dict(r) for r in conn.execute("SELECT * FROM fleet_rates ORDER BY id").fetchall()]
                self.send_json({"fleet": rows})
                return

            if path == "/api/admin/reviews":
                if not self.require_admin(conn):
                    return
                rows = [dict(r) for r in conn.execute("SELECT * FROM reviews ORDER BY id DESC").fetchall()]
                self.send_json({"reviews": rows})
                return

            if path == "/api/admin/settings":
                if not self.require_admin(conn):
                    return
                self.send_json({"settings": self.get_settings_dict(conn)})
                return

            self.send_json({"error": "Endpoint not found"}, 404)
        finally:
            conn.close()

    def _query_admin_bookings(self, conn: sqlite3.Connection, qs: dict) -> list[dict]:
        clauses = []
        params = []
        status = (qs.get("status", [""])[0] or "").strip()
        vehicle = (qs.get("vehicle", [""])[0] or "").strip()
        date_val = (qs.get("date", [""])[0] or "").strip()
        search = (qs.get("search", [""])[0] or "").strip()

        if status and status != "All":
            clauses.append("b.status = ?")
            params.append(status)
        if vehicle and vehicle != "All":
            clauses.append("b.vehicle_category = ?")
            params.append(vehicle)
        if date_val:
            clauses.append("b.journey_date = ?")
            params.append(date_val)
        if search:
            like = f"%{search}%"
            clauses.append(
                "(b.booking_id LIKE ? OR b.customer_name LIKE ? OR b.mobile LIKE ? "
                "OR b.pickup_location LIKE ? OR b.drop_location LIKE ? OR d.name LIKE ? OR o.name LIKE ?)"
            )
            params.extend([like] * 7)

        where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
        sql = f"""
            SELECT b.*,
                   o.name AS owner_name, o.phone AS owner_phone, o.vehicle_model AS owner_vehicle_model,
                   o.vehicle_reg_no AS owner_vehicle_reg_no,
                   d.name AS driver_name, d.phone AS driver_phone
            FROM bookings b
            LEFT JOIN car_owners o ON b.owner_id = o.id
            LEFT JOIN drivers d ON b.driver_id = d.id
            {where}
            ORDER BY b.id DESC
        """
        return [dict(r) for r in conn.execute(sql, params).fetchall()]

    # --- POST API ---
    def handle_api_post(self, path: str) -> None:
        body = self.read_json()
        conn = get_db()
        try:
            if path == "/api/bookings":
                mobile = normalize_phone(str(body.get("mobile", "")))
                pickup = str(body.get("pickup_location", "")).strip()
                drop = str(body.get("drop_location", "")).strip()
                journey_date = str(body.get("journey_date", "")).strip()
                journey_time = str(body.get("journey_time", "09:00")).strip() or "09:00"
                service_type = str(body.get("service_type", "One Way")).strip()
                vehicle_category = str(body.get("vehicle_category", "Sedan")).strip()
                customer_name = str(body.get("customer_name", "")).strip()
                notes = str(body.get("notes", "")).strip()
                lang = "te" if body.get("language") == "te" else "en"
                try:
                    passengers = max(1, min(40, int(body.get("passengers") or 4)))
                except (ValueError, TypeError):
                    passengers = 4

                if not pickup or not drop:
                    self.send_json({"error": "Pickup and Drop locations are required"}, 400)
                    return
                if not re.match(r"^[6-9]\d{9}$", mobile):
                    self.send_json({"error": "Please enter a valid 10-digit Indian mobile number"}, 400)
                    return
                if not journey_date:
                    self.send_json({"error": "Please select a journey date"}, 400)
                    return
                if service_type not in VALID_SERVICES:
                    service_type = "One Way"
                if vehicle_category not in VALID_VEHICLES:
                    vehicle_category = "Sedan"

                est = estimate_fare(conn, service_type, vehicle_category, pickup, drop)
                bid = generate_unique_booking_id(conn)
                now = utc_now_iso()
                with conn:
                    cur = conn.execute(
                        """INSERT INTO bookings
                        (booking_id, customer_name, mobile, pickup_location, drop_location,
                         journey_date, journey_time, service_type, vehicle_category, passengers,
                         notes, estimated_fare, status, source, language, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', 'Website', ?, ?, ?)""",
                        (bid, customer_name, mobile, pickup, drop, journey_date, journey_time,
                         service_type, vehicle_category, passengers, notes, est, lang, now, now),
                    )
                    booking = dict(fetch_booking_joined(conn, row_id=cur.lastrowid))

                settings = self.get_settings_dict(conn)
                wa_url = build_whatsapp_url(settings.get("whatsapp_number", "919849665410"), booking, lang)
                self.send_json({
                    "message": "Booking request received successfully!",
                    "booking": booking,
                    "whatsapp_url": wa_url,
                }, 201)
                return

            if path == "/api/reviews":
                name = str(body.get("customer_name", "")).strip()
                city = str(body.get("city", "")).strip()
                comment = str(body.get("comment", "")).strip()
                try:
                    rating = max(1, min(5, int(body.get("rating") or 5)))
                except (ValueError, TypeError):
                    rating = 5
                if not name or not city or len(comment) < 5:
                    self.send_json({"error": "Please fill name, city, and a short review"}, 400)
                    return
                with conn:
                    conn.execute(
                        """INSERT INTO reviews (customer_name, city, rating, comment_en, comment_te, approved, created_at)
                           VALUES (?, ?, ?, ?, ?, 0, ?)""",
                        (name, city, rating, comment, comment, utc_now_iso()),
                    )
                self.send_json({"message": "Thank you! Your review has been submitted for approval."}, 201)
                return

            if path == "/api/admin/login":
                username = str(body.get("username", "")).strip()
                password = str(body.get("password", ""))
                row = conn.execute("SELECT * FROM admins WHERE username = ?", (username,)).fetchone()
                if not row or not verify_password(password, row["password_hash"]):
                    self.send_json({"error": "Invalid username or password"}, 401)
                    return
                token = secrets.token_hex(32)
                expires = (datetime.now(timezone.utc) + timedelta(days=7)).strftime("%Y-%m-%d %H:%M:%S")
                with conn:
                    conn.execute(
                        "INSERT INTO sessions (token, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
                        (token, row["id"], utc_now_iso(), expires),
                    )
                cookie_header = f"sgt_session={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800"
                self.send_json(
                    {
                        "token": token,
                        "admin": {"id": row["id"], "username": row["username"], "full_name": row["full_name"], "role": row["role"]},
                    },
                    200,
                    {"Set-Cookie": cookie_header},
                )
                return

            if path == "/api/admin/logout":
                token = self.get_session_token()
                if token:
                    with conn:
                        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                self.send_json({"ok": True}, 200, {"Set-Cookie": "sgt_session=; Path=/; HttpOnly; Max-Age=0"})
                return

            if path == "/api/admin/change-password":
                admin = self.require_admin(conn)
                if not admin:
                    return
                current_pw = str(body.get("current_password", ""))
                new_pw = str(body.get("new_password", ""))
                if len(new_pw) < 6:
                    self.send_json({"error": "New password must be at least 6 characters"}, 400)
                    return
                row = conn.execute("SELECT password_hash FROM admins WHERE id = ?", (admin["id"],)).fetchone()
                if not verify_password(current_pw, row["password_hash"]):
                    self.send_json({"error": "Current password is incorrect"}, 400)
                    return
                with conn:
                    conn.execute("UPDATE admins SET password_hash = ? WHERE id = ?", (hash_password(new_pw), admin["id"]))
                self.send_json({"message": "Password updated successfully"})
                return

            if path == "/api/admin/bookings":
                if not self.require_admin(conn):
                    return
                mobile = normalize_phone(str(body.get("mobile", "")))
                pickup = str(body.get("pickup_location", "")).strip()
                drop = str(body.get("drop_location", "")).strip()
                journey_date = str(body.get("journey_date", datetime.now().strftime("%Y-%m-%d"))).strip()
                journey_time = str(body.get("journey_time", "09:00")).strip()
                service_type = str(body.get("service_type", "One Way")).strip()
                vehicle_category = str(body.get("vehicle_category", "Sedan")).strip()
                status = str(body.get("status", "New")).strip()
                if status not in VALID_STATUSES:
                    status = "New"
                if service_type not in VALID_SERVICES:
                    service_type = "One Way"
                if vehicle_category not in VALID_VEHICLES:
                    vehicle_category = "Sedan"
                if not pickup or not drop or len(mobile) < 10:
                    self.send_json({"error": "Pickup, drop, and valid mobile number are required"}, 400)
                    return
                est = int(body.get("estimated_fare") or 0) or estimate_fare(conn, service_type, vehicle_category, pickup, drop)
                bid = generate_unique_booking_id(conn)
                now = utc_now_iso()
                owner_id = body.get("owner_id") or None
                driver_id = body.get("driver_id") or None
                with conn:
                    cur = conn.execute(
                        """INSERT INTO bookings
                        (booking_id, customer_name, mobile, pickup_location, drop_location, journey_date,
                         journey_time, service_type, vehicle_category, passengers, notes, estimated_fare,
                         status, owner_id, driver_id, vehicle_reg_no, admin_notes, source, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            bid,
                            str(body.get("customer_name", "")).strip(),
                            mobile,
                            pickup,
                            drop,
                            journey_date,
                            journey_time,
                            service_type,
                            vehicle_category,
                            int(body.get("passengers") or 4),
                            str(body.get("notes", "")).strip(),
                            est,
                            status,
                            int(owner_id) if owner_id else None,
                            int(driver_id) if driver_id else None,
                            str(body.get("vehicle_reg_no", "")).strip(),
                            str(body.get("admin_notes", "")).strip(),
                            str(body.get("source", "Phone")).strip() or "Phone",
                            now,
                            now,
                        ),
                    )
                    booking = dict(fetch_booking_joined(conn, row_id=cur.lastrowid))
                self.send_json({"booking": booking}, 201)
                return

            if path == "/api/admin/owners":
                if not self.require_admin(conn):
                    return
                name = str(body.get("name", "")).strip()
                phone = normalize_phone(str(body.get("phone", "")))
                vmodel = str(body.get("vehicle_model", "")).strip()
                vreg = str(body.get("vehicle_reg_no", "")).strip().upper()
                vcat = str(body.get("vehicle_category", "Sedan")).strip()
                if not name or len(phone) < 10 or not vmodel or not vreg:
                    self.send_json({"error": "Name, phone, vehicle model, and registration no are required"}, 400)
                    return
                status = str(body.get("status", "Active"))
                if status not in VALID_OWNER_STATUSES:
                    status = "Active"
                with conn:
                    cur = conn.execute(
                        """INSERT INTO car_owners
                        (name, phone, alt_phone, city, vehicle_model, vehicle_reg_no, vehicle_category,
                         commission_pct, status, notes, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            name, phone, normalize_phone(str(body.get("alt_phone", ""))),
                            str(body.get("city", "Rajanagaram")).strip(), vmodel, vreg,
                            vcat if vcat in VALID_VEHICLES else "Sedan",
                            float(body.get("commission_pct") or 10.0), status,
                            str(body.get("notes", "")).strip(), utc_now_iso(),
                        ),
                    )
                    owner = dict(conn.execute("SELECT * FROM car_owners WHERE id = ?", (cur.lastrowid,)).fetchone())
                self.send_json({"owner": owner}, 201)
                return

            if path == "/api/admin/drivers":
                if not self.require_admin(conn):
                    return
                name = str(body.get("name", "")).strip()
                phone = normalize_phone(str(body.get("phone", "")))
                if not name or len(phone) < 10:
                    self.send_json({"error": "Driver name and valid phone are required"}, 400)
                    return
                owner_id = body.get("owner_id") or None
                status = str(body.get("status", "Available"))
                if status not in VALID_DRIVER_STATUSES:
                    status = "Available"
                with conn:
                    cur = conn.execute(
                        """INSERT INTO drivers
                        (name, phone, license_no, city, experience_years, owner_id, status, notes, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            name, phone, str(body.get("license_no", "")).strip().upper(),
                            str(body.get("city", "Rajanagaram")).strip(),
                            int(body.get("experience_years") or 3),
                            int(owner_id) if owner_id else None,
                            status, str(body.get("notes", "")).strip(), utc_now_iso(),
                        ),
                    )
                    driver = dict(conn.execute("SELECT * FROM drivers WHERE id = ?", (cur.lastrowid,)).fetchone())
                self.send_json({"driver": driver}, 201)
                return

            self.send_json({"error": "Endpoint not found"}, 404)
        finally:
            conn.close()

    # --- PATCH API ---
    def handle_api_patch(self, path: str) -> None:
        body = self.read_json()
        conn = get_db()
        try:
            m = re.match(r"^/api/admin/bookings/(\d+)$", path)
            if m:
                if not self.require_admin(conn):
                    return
                bid = int(m.group(1))
                existing = conn.execute("SELECT * FROM bookings WHERE id = ?", (bid,)).fetchone()
                if not existing:
                    self.send_json({"error": "Booking not found"}, 404)
                    return

                updates = []
                params = []
                for field in (
                    "customer_name", "mobile", "pickup_location", "drop_location",
                    "journey_date", "journey_time", "service_type", "vehicle_category",
                    "passengers", "notes", "estimated_fare", "status", "vehicle_reg_no",
                    "admin_notes",
                ):
                    if field in body:
                        val = body[field]
                        if field == "status" and val not in VALID_STATUSES:
                            self.send_json({"error": f"Invalid status: {val}"}, 400)
                            return
                        if field == "mobile":
                            val = normalize_phone(str(val))
                        if field in ("passengers", "estimated_fare"):
                            val = int(val or 0)
                        updates.append(f"{field} = ?")
                        params.append(val)

                for fk in ("owner_id", "driver_id"):
                    if fk in body:
                        val = body[fk]
                        updates.append(f"{fk} = ?")
                        params.append(int(val) if val not in (None, "", 0, "0") else None)

                if not updates:
                    self.send_json({"booking": dict(fetch_booking_joined(conn, row_id=bid))})
                    return

                # Auto-fill vehicle reg no from owner when assigning owner and none provided
                if "owner_id" in body and body.get("owner_id") and not body.get("vehicle_reg_no") and not existing["vehicle_reg_no"]:
                    orow = conn.execute("SELECT vehicle_reg_no FROM car_owners WHERE id = ?", (int(body["owner_id"]),)).fetchone()
                    if orow:
                        updates.append("vehicle_reg_no = ?")
                        params.append(orow["vehicle_reg_no"])

                updates.append("updated_at = ?")
                params.append(utc_now_iso())
                params.append(bid)
                with conn:
                    conn.execute(f"UPDATE bookings SET {', '.join(updates)} WHERE id = ?", params)
                    # Reflect driver status neatly
                    if "driver_id" in body and body.get("driver_id"):
                        new_status = body.get("status", existing["status"])
                        if new_status == "Confirmed":
                            conn.execute("UPDATE drivers SET status = 'On Trip' WHERE id = ?", (int(body["driver_id"]),))
                        elif new_status in ("Completed", "Cancelled"):
                            conn.execute("UPDATE drivers SET status = 'Available' WHERE id = ?", (int(body["driver_id"]),))
                self.send_json({"booking": dict(fetch_booking_joined(conn, row_id=bid))})
                return

            m = re.match(r"^/api/admin/owners/(\d+)$", path)
            if m:
                if not self.require_admin(conn):
                    return
                oid = int(m.group(1))
                updates, params = [], []
                for f in ("name", "phone", "alt_phone", "city", "vehicle_model", "vehicle_reg_no", "vehicle_category", "commission_pct", "status", "notes"):
                    if f in body:
                        v = body[f]
                        if f in ("phone", "alt_phone"):
                            v = normalize_phone(str(v))
                        elif f == "vehicle_reg_no":
                            v = str(v).upper().strip()
                        elif f == "commission_pct":
                            v = float(v or 0)
                        updates.append(f"{f} = ?")
                        params.append(v)
                if updates:
                    params.append(oid)
                    with conn:
                        conn.execute(f"UPDATE car_owners SET {', '.join(updates)} WHERE id = ?", params)
                row = conn.execute("SELECT * FROM car_owners WHERE id = ?", (oid,)).fetchone()
                if not row:
                    self.send_json({"error": "Owner not found"}, 404)
                    return
                self.send_json({"owner": dict(row)})
                return

            m = re.match(r"^/api/admin/drivers/(\d+)$", path)
            if m:
                if not self.require_admin(conn):
                    return
                did = int(m.group(1))
                updates, params = [], []
                for f in ("name", "phone", "license_no", "city", "experience_years", "owner_id", "status", "notes"):
                    if f in body:
                        v = body[f]
                        if f == "phone":
                            v = normalize_phone(str(v))
                        elif f == "owner_id":
                            v = int(v) if v not in (None, "", 0, "0") else None
                        elif f == "experience_years":
                            v = int(v or 0)
                        updates.append(f"{f} = ?")
                        params.append(v)
                if updates:
                    params.append(did)
                    with conn:
                        conn.execute(f"UPDATE drivers SET {', '.join(updates)} WHERE id = ?", params)
                row = conn.execute("SELECT * FROM drivers WHERE id = ?", (did,)).fetchone()
                if not row:
                    self.send_json({"error": "Driver not found"}, 404)
                    return
                self.send_json({"driver": dict(row)})
                return

            m = re.match(r"^/api/admin/fleet/(\d+)$", path)
            if m:
                if not self.require_admin(conn):
                    return
                fid = int(m.group(1))
                updates, params = [], []
                for f in ("rate_per_km", "min_km_day", "local_8hr_rate", "available", "models"):
                    if f in body:
                        updates.append(f"{f} = ?")
                        params.append(int(body[f]) if f != "models" else str(body[f]))
                if updates:
                    params.append(fid)
                    with conn:
                        conn.execute(f"UPDATE fleet_rates SET {', '.join(updates)} WHERE id = ?", params)
                row = conn.execute("SELECT * FROM fleet_rates WHERE id = ?", (fid,)).fetchone()
                self.send_json({"vehicle": dict(row)} if row else {"error": "Not found"}, 200 if row else 404)
                return

            m = re.match(r"^/api/admin/reviews/(\d+)$", path)
            if m:
                if not self.require_admin(conn):
                    return
                rid = int(m.group(1))
                if "approved" in body:
                    with conn:
                        conn.execute("UPDATE reviews SET approved = ? WHERE id = ?", (1 if body["approved"] else 0, rid))
                row = conn.execute("SELECT * FROM reviews WHERE id = ?", (rid,)).fetchone()
                self.send_json({"review": dict(row)} if row else {"error": "Not found"}, 200 if row else 404)
                return

            if path == "/api/admin/settings":
                if not self.require_admin(conn):
                    return
                with conn:
                    for k, v in body.items():
                        if isinstance(k, str) and len(k) < 50:
                            conn.execute(
                                "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                                (k, str(v)),
                            )
                self.send_json({"settings": self.get_settings_dict(conn)})
                return

            self.send_json({"error": "Endpoint not found"}, 404)
        finally:
            conn.close()

    # --- DELETE API ---
    def handle_api_delete(self, path: str) -> None:
        conn = get_db()
        try:
            for pattern, table in (
                (r"^/api/admin/bookings/(\d+)$", "bookings"),
                (r"^/api/admin/owners/(\d+)$", "car_owners"),
                (r"^/api/admin/drivers/(\d+)$", "drivers"),
                (r"^/api/admin/reviews/(\d+)$", "reviews"),
            ):
                m = re.match(pattern, path)
                if m:
                    if not self.require_admin(conn):
                        return
                    with conn:
                        cur = conn.execute(f"DELETE FROM {table} WHERE id = ?", (int(m.group(1)),))
                    if cur.rowcount == 0:
                        self.send_json({"error": "Record not found"}, 404)
                        return
                    self.send_json({"deleted": True})
                    return
            self.send_json({"error": "Endpoint not found"}, 404)
        finally:
            conn.close()


def main() -> None:
    init_db()
    mimetypes.add_type("image/webp", ".webp")
    mimetypes.add_type("application/xml", ".xml")
    server = ThreadingHTTPServer((HOST, PORT), AppHandler)
    print("=" * 60)
    print("  Sri Gopi Taxi Travels — Full-Stack Booking Server Running")
    print("=" * 60)
    print(f"  Website:         http://localhost:{PORT}/")
    print(f"  Admin Dashboard: http://localhost:{PORT}/admin")
    print(f"  SQLite Database: {DB_PATH}")
    print(f"  Default Admin:   admin / Gopi@2026")
    print("=" * 60)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
