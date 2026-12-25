import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Cookie, HTTPException, Response

from lib.db import db
from models.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])
SESSION_COOKIE = "deepguard_session"
SESSION_AGE = 60 * 60 * 24 * 30


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 160_000)
    return f"{salt.hex()}${digest.hex()}"


def _check_password(password: str, encoded: str) -> bool:
    try:
        salt_hex, digest_hex = encoded.split("$", 1)
        expected = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 160_000).hex()
        return hmac.compare_digest(expected, digest_hex)
    except (ValueError, TypeError):
        return False


def _user_response(doc: dict) -> UserResponse:
    return UserResponse(id=doc["id"], email=doc["email"], username=doc["username"], created_at=doc["created_at"])


async def _open_session(response: Response, user_id: str) -> None:
    token = secrets.token_urlsafe(32)
    await db.sessions.insert_one({"token": token, "user_id": user_id, "created_at": datetime.now(timezone.utc)})
    response.set_cookie(SESSION_COOKIE, token, httponly=True, samesite="lax", max_age=SESSION_AGE)


@router.post("/register", response_model=AuthResponse, status_code=201)
async def register(payload: RegisterRequest, response: Response):
    email = str(payload.email).lower()
    username = payload.username.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(409, "Email address already registered. Try with another email or sign in.")
    if await db.users.find_one({"username": username}):
        raise HTTPException(409, "Username is already taken. Try with another username.")

    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "username": username,
        "password_hash": _hash_password(payload.password),
        "created_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(user)
    await _open_session(response, user["id"])
    return AuthResponse(user=_user_response(user))


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, response: Response):
    identifier = payload.identifier.lower().strip()
    user = await db.users.find_one({"$or": [{"email": identifier}, {"username": identifier}]})
    if not user or not _check_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(401, "That sign-in did not match. Check your details and try again.")
    await _open_session(response, user["id"])
    return AuthResponse(user=_user_response(user))


@router.get("/me", response_model=AuthResponse)
async def current_user(deepguard_session: str | None = Cookie(default=None)):
    if not deepguard_session:
        return AuthResponse(user=None)
    session = await db.sessions.find_one({"token": deepguard_session})
    if not session:
        return AuthResponse(user=None)
    user = await db.users.find_one({"id": session["user_id"]})
    return AuthResponse(user=_user_response(user) if user else None)


@router.post("/logout", status_code=204)
async def logout(response: Response, deepguard_session: str | None = Cookie(default=None)):
    if deepguard_session:
        await db.sessions.delete_one({"token": deepguard_session})
    response.delete_cookie(SESSION_COOKIE)
