from __future__ import annotations

import hashlib
import hmac
import os
import re
import secrets
import smtplib
import sqlite3
import time
from email.message import EmailMessage
from pathlib import Path
from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, field_validator

router = APIRouter(prefix="/api/auth", tags=["authentication"])

SESSION_COOKIE = "fieldwork_session"
SESSION_TTL_SECONDS = 14 * 24 * 60 * 60
RESET_TTL_SECONDS = 60 * 60
DB_PATH = Path(
    os.getenv("FIELDWORK_DB_PATH", str(Path(__file__).with_name("fieldwork.sqlite3")))
)


class ClosingConnection(sqlite3.Connection):
    def __exit__(self, exc_type, exc_value, traceback):
        try:
            return super().__exit__(exc_type, exc_value, traceback)
        finally:
            self.close()


def connect_db() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH, timeout=10, factory=ClosingConnection)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_auth_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with connect_db() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS auth_sessions_expiry
                ON auth_sessions(expires_at);
            CREATE TABLE IF NOT EXISTS password_resets (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS password_resets_expiry
                ON password_resets(expires_at);
            CREATE TABLE IF NOT EXISTS lab_completions (
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                experiment_id TEXT NOT NULL,
                completed_at INTEGER NOT NULL,
                PRIMARY KEY (user_id, experiment_id)
            );
            CREATE INDEX IF NOT EXISTS lab_completions_user
                ON lab_completions(user_id);
            """
        )


initialize_auth_db()


class RegisterInput(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=10, max_length=128)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Enter your full name.")
        return value

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        value = value.strip().casefold()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Enter a valid email address.")
        return value


class LoginInput(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        return value.strip().casefold()


class ForgotPasswordInput(BaseModel):
    email: str = Field(min_length=5, max_length=254)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        return value.strip().casefold()


class ResetPasswordInput(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    password: str = Field(min_length=10, max_length=128)


class ProfileInput(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    email: str | None = Field(default=None, min_length=5, max_length=254)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Enter your full name.")
        return value

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip().casefold()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Enter a valid email address.")
        return value


class CompletionInput(BaseModel):
    experiment_id: str = Field(min_length=1, max_length=80)


LEADERBOARD_EXPERIMENT_IDS = frozenset({
    "projectile-motion", "simple-pendulum", "newtons-laws", "ohms-law-physics",
    "ohms-law", "hookes-law", "work-energy-power", "wave-motion", "free-fall",
    "series-circuit", "parallel-circuit", "kvl", "kcl", "rc-circuit", "ac-dc",
    "cam-follower", "gear-mechanism", "four-bar-linkage", "mech-pendulum",
    "pulley-system", "spring-mass", "centrifugal-force", "titration",
    "ph-measurement", "equation-balancing", "reaction-rate", "molarity",
    "gas-laws", "sorting", "searching", "cpu-scheduling", "memory-management",
    "network-packets", "sql-playground", "data-structures",
})


def public_user(row: sqlite3.Row) -> dict[str, str]:
    return {
        "id": row["id"],
        "name": row["full_name"],
        "email": row["email"],
        "created_at": str(row["created_at"]),
    }


def hash_password(password: str, salt: bytes | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=64,
    )
    return salt.hex(), digest.hex()


def verify_password(password: str, salt_hex: str, expected_hex: str) -> bool:
    salt = bytes.fromhex(salt_hex)
    _, actual_hex = hash_password(password, salt)
    return hmac.compare_digest(actual_hex, expected_hex)


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def issue_session(response: Response, user_id: str) -> None:
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    with connect_db() as connection:
        connection.execute("DELETE FROM auth_sessions WHERE expires_at <= ?", (now,))
        connection.execute(
            "INSERT INTO auth_sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (token_digest(token), user_id, now + SESSION_TTL_SECONDS),
        )
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        secure=os.getenv("FIELDWORK_COOKIE_SECURE", "").lower() in {"1", "true", "yes"}
        or os.getenv("FIELDWORK_ENV", "development").lower() == "production",
        samesite="lax",
        path="/",
    )


def current_user(request: Request) -> dict[str, str]:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in to continue.")
    now = int(time.time())
    with connect_db() as connection:
        row = connection.execute(
            """
            SELECT users.* FROM auth_sessions
            JOIN users ON users.id = auth_sessions.user_id
            WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?
            """,
            (token_digest(token), now),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Your session has expired.")
    return public_user(row)


CurrentUser = Annotated[dict[str, str], Depends(current_user)]


@router.post("/completions", status_code=status.HTTP_201_CREATED)
def record_completion(data: CompletionInput, user: CurrentUser) -> dict[str, str]:
    if data.experiment_id not in LEADERBOARD_EXPERIMENT_IDS:
        raise HTTPException(status_code=404, detail="Unknown catalog experiment.")
    with connect_db() as connection:
        connection.execute(
            """
            INSERT INTO lab_completions(user_id, experiment_id, completed_at)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id, experiment_id) DO NOTHING
            """,
            (user["id"], data.experiment_id, int(time.time())),
        )
    return {"status": "recorded"}


@router.get("/leaderboard")
def leaderboard(user: CurrentUser) -> dict[str, object]:
    with connect_db() as connection:
        rows = connection.execute(
            """
            SELECT users.id, users.full_name, COUNT(lab_completions.experiment_id) AS completions
            FROM users
            JOIN lab_completions ON lab_completions.user_id = users.id
            GROUP BY users.id
            ORDER BY completions DESC, users.full_name COLLATE NOCASE ASC
            """
        ).fetchall()

    ranked = []
    previous_completions = None
    current_rank = 0
    current_user_entry = None
    for position, row in enumerate(rows, start=1):
        completions = row["completions"]
        if completions != previous_completions:
            current_rank = position
            previous_completions = completions
        name_parts = row["full_name"].split()
        display_name = f"{name_parts[0]} {name_parts[-1][0]}." if len(name_parts) > 1 else name_parts[0]
        entry = {
            "rank": current_rank,
            "display_name": display_name,
            "completed_experiments": completions,
            "xp": completions * 120,
            "is_current_user": row["id"] == user["id"],
        }
        if position <= 50:
            ranked.append(entry)
        if entry["is_current_user"]:
            current_user_entry = entry

    return {
        "entries": ranked,
        "current_user": current_user_entry,
        "total_ranked": len(rows),
    }


def make_reset_url(token: str) -> str:
    if os.getenv("FIELDWORK_ENV", "development").lower() == "production":
        base_url = os.getenv("FIELDWORK_PUBLIC_URL", "").rstrip("/")
        if not base_url:
            raise RuntimeError("FIELDWORK_PUBLIC_URL must be set in production.")
    else:
        base_url = os.getenv("FIELDWORK_PUBLIC_URL", "http://127.0.0.1:5173").rstrip("/")
    return f"{base_url}/?{urlencode({'reset_token': token})}"


def send_reset_email(email: str, url: str) -> None:
    host = os.getenv("SMTP_HOST")
    sender = os.getenv("SMTP_FROM")
    if not host or not sender:
        raise RuntimeError("SMTP_HOST and SMTP_FROM are required to send password reset email.")

    message = EmailMessage()
    message["Subject"] = "Reset your Fieldwork password"
    message["From"] = sender
    message["To"] = email
    message.set_content(
        "A password reset was requested for your Fieldwork account.\n\n"
        f"Use this one-time link within one hour:\n{url}\n\n"
        "If you did not request this, you can ignore this message."
    )

    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USERNAME")
    password = os.getenv("SMTP_PASSWORD")
    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=10) as server:
            if username:
                server.login(username, password or "")
            server.send_message(message)
        return

    with smtplib.SMTP(host, port, timeout=10) as server:
        server.starttls()
        if username:
            server.login(username, password or "")
        server.send_message(message)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterInput, response: Response) -> dict[str, dict[str, str]]:
    salt, password_hash = hash_password(data.password)
    user_id = secrets.token_hex(16)
    now = int(time.time())
    try:
        with connect_db() as connection:
            connection.execute(
                """
                INSERT INTO users(id, full_name, email, password_salt, password_hash, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (user_id, data.name, data.email, salt, password_hash, now),
            )
            user = connection.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail="An account with this email already exists.") from exc

    issue_session(response, user_id)
    return {"user": public_user(user)}


@router.post("/login")
def login(data: LoginInput, response: Response) -> dict[str, dict[str, str]]:
    with connect_db() as connection:
        user = connection.execute("SELECT * FROM users WHERE email = ?", (data.email,)).fetchone()
    if user is None or not verify_password(data.password, user["password_salt"], user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")

    issue_session(response, user["id"])
    return {"user": public_user(user)}


@router.get("/me")
def me(user: CurrentUser) -> dict[str, dict[str, str]]:
    return {"user": user}


@router.patch("/profile")
def update_profile(data: ProfileInput, user: CurrentUser) -> dict[str, dict[str, str]]:
    if data.name is None and data.email is None:
        raise HTTPException(status_code=400, detail="There are no profile changes to save.")
    values: dict[str, str] = {}
    if data.name is not None:
        values["full_name"] = data.name
    if data.email is not None:
        values["email"] = data.email
    assignments = ", ".join(f"{column} = ?" for column in values)
    try:
        with connect_db() as connection:
            connection.execute(
                f"UPDATE users SET {assignments} WHERE id = ?",
                (*values.values(), user["id"]),
            )
            updated = connection.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail="That email address is already registered.") from exc
    return {"user": public_user(updated)}


@router.post("/logout")
def logout(request: Request, response: Response) -> dict[str, str]:
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        with connect_db() as connection:
            connection.execute("DELETE FROM auth_sessions WHERE token_hash = ?", (token_digest(token),))
    response.delete_cookie(SESSION_COOKIE, path="/", httponly=True, samesite="lax")
    return {"status": "signed out"}


@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordInput) -> dict[str, str | None]:
    generic_message = "If an account exists for that email, password reset instructions are on the way."
    now = int(time.time())
    with connect_db() as connection:
        connection.execute("DELETE FROM password_resets WHERE expires_at <= ?", (now,))
        user = connection.execute("SELECT id FROM users WHERE email = ?", (data.email,)).fetchone()
        if user is None:
            return {"message": generic_message, "development_reset_url": None}
        token = secrets.token_urlsafe(32)
        connection.execute(
            "INSERT INTO password_resets(token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (token_digest(token), user["id"], now + RESET_TTL_SECONDS),
        )

    try:
        reset_url = make_reset_url(token)
        if os.getenv("AUTH_DEV_RESET_LINKS", "").lower() in {"1", "true", "yes"}:
            return {"message": generic_message, "development_reset_url": reset_url}
        send_reset_email(data.email, reset_url)
    except (OSError, RuntimeError, smtplib.SMTPException, ValueError) as exc:
        with connect_db() as connection:
            connection.execute("DELETE FROM password_resets WHERE token_hash = ?", (token_digest(token),))
        print(f"Password reset email could not be sent: {exc}")
        raise HTTPException(
            status_code=503,
            detail="Password reset email is not configured. Contact the lab administrator.",
        ) from exc
    return {"message": generic_message, "development_reset_url": None}


@router.post("/reset-password")
def reset_password(data: ResetPasswordInput, response: Response) -> dict[str, dict[str, str]]:
    now = int(time.time())
    digest = token_digest(data.token)
    with connect_db() as connection:
        reset = connection.execute(
            "SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?",
            (digest, now),
        ).fetchone()
        if reset is None:
            raise HTTPException(status_code=400, detail="This reset link is invalid or has expired.")
        salt, password_hash = hash_password(data.password)
        connection.execute(
            "UPDATE users SET password_salt = ?, password_hash = ? WHERE id = ?",
            (salt, password_hash, reset["user_id"]),
        )
        connection.execute("DELETE FROM password_resets WHERE user_id = ?", (reset["user_id"],))
        connection.execute("DELETE FROM auth_sessions WHERE user_id = ?", (reset["user_id"],))
        user = connection.execute("SELECT * FROM users WHERE id = ?", (reset["user_id"],)).fetchone()
    issue_session(response, user["id"])
    return {"user": public_user(user)}
