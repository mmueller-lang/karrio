"""SCHLEIF-TEC (Zweig stc): Anmeldung mit dem Windows-Konto über Authelia (OIDC).

Das Dashboard meldet den Benutzer bei Authelia an und schickt das ID-Token an
POST /api/token/oidc. Dieser Endpunkt prüft Signatur (JWKS von Authelia), Aussteller,
Empfänger und Ablauf, ordnet den AD-Anmeldenamen (preferred_username) über eine feste
Liste einem aktiven Karrio-Benutzer zu und gibt ein Karrio-Tokenpaar aus – genau wie
/api/token nach E-Mail und Passwort.

Einstellungen (Umgebung):
  STC_OIDC_ISSUER     z. B. https://auth.example.com
  STC_OIDC_CLIENT_ID  z. B. karrio
  STC_OIDC_USER_MAP   z. B. alice=team@example.com,bob=team@example.com
  STC_OIDC_JWKS_URL   optional, Standard <ISSUER>/jwks.json
Fehlt eine der ersten drei, ist der Endpunkt abgeschaltet (404).
"""
import logging

import jwt as pyjwt
from decouple import config
from django.contrib.auth import get_user_model
from django.contrib.auth.models import update_last_login
from django.urls import path
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.settings import api_settings

from karrio.server.urls.jwt import (
    TokenObtainPairSerializer,
    _build_token_response,
    set_auth_cookies,
)

logger = logging.getLogger(__name__)
User = get_user_model()

ISSUER = config("STC_OIDC_ISSUER", default="").rstrip("/")
CLIENT_ID = config("STC_OIDC_CLIENT_ID", default="")
JWKS_URL = config("STC_OIDC_JWKS_URL", default=f"{ISSUER}/jwks.json" if ISSUER else "")
USER_MAP = {
    name.strip().lower(): email.strip().lower()
    for name, email in (
        pair.split("=", 1)
        for pair in config("STC_OIDC_USER_MAP", default="").split(",")
        if "=" in pair
    )
    if name.strip() and email.strip()
}
ENABLED = bool(ISSUER and CLIENT_ID and USER_MAP)
ALGORITHMS = ["RS256", "RS512", "PS256", "ES256", "ES512"]

_jwks_client = pyjwt.PyJWKClient(JWKS_URL, cache_keys=True, lifespan=3600) if ENABLED else None


def _error(message, code):
    return Response({"errors": [{"message": message}]}, status=code)


class OIDCTokenExchange(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        if not ENABLED:
            return _error("Anmeldung mit dem Windows-Konto ist nicht eingerichtet.", status.HTTP_404_NOT_FOUND)

        id_token = request.data.get("id_token") if hasattr(request.data, "get") else None
        if not isinstance(id_token, str) or not id_token:
            return _error("id_token fehlt.", status.HTTP_400_BAD_REQUEST)

        try:
            signing_key = _jwks_client.get_signing_key_from_jwt(id_token)
            claims = pyjwt.decode(
                id_token,
                signing_key.key,
                algorithms=ALGORITHMS,
                audience=CLIENT_ID,
                issuer=ISSUER,
                leeway=30,
                options={"require": ["exp", "iat", "iss", "aud", "sub"]},
            )
        except Exception as exc:  # Signatur, Ablauf, Aussteller, Empfänger, JWKS nicht erreichbar
            logger.warning("STC-OIDC: ID-Token abgelehnt: %s", exc.__class__.__name__)
            return _error("Anmeldung abgelehnt.", status.HTTP_401_UNAUTHORIZED)

        username = str(claims.get("preferred_username") or "").strip().lower()
        email = USER_MAP.get(username)
        if not email:
            logger.warning("STC-OIDC: AD-Benutzer %r ist für Karrio nicht freigegeben", username)
            return _error("Kein Zugang zu Karrio.", status.HTTP_403_FORBIDDEN)

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user is None:
            logger.warning("STC-OIDC: kein aktiver Karrio-Benutzer %r für AD-Benutzer %r", email, username)
            return _error("Kein Zugang zu Karrio.", status.HTTP_403_FORBIDDEN)

        refresh = TokenObtainPairSerializer.get_token(user)
        access = str(refresh.access_token)
        if api_settings.UPDATE_LAST_LOGIN:
            update_last_login(None, user)

        logger.info("STC-OIDC: Anmeldung %r als %r", username, email)
        response = _build_token_response(access, str(refresh))
        set_auth_cookies(response, access, str(refresh))
        return response


urlpatterns = [
    path("api/token/oidc", OIDCTokenExchange.as_view(), name="stc-oidc-token"),
]
