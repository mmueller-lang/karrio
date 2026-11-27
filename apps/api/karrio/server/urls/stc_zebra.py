"""SCHLEIF-TEC (Zweig stc): Etikett direkt an den Zebra-Etikettendrucker senden.

POST /v1/stc/shipments/<id>/zebra
Nimmt das ZPL-Original der Sendung (Zusatzdokument „zpl_label“, gespeichert vom UPS-Connector, wenn ZPL
angefordert wurde) und schickt es per Rohdruck (TCP 9100) an den Drucker aus STC_ZEBRA_PRINTER
(z. B. „192.168.10.166:9100“). Zugriff nur auf eigene Sendungen (access_by), Anmeldung wie jede andere API.
"""
import base64
import logging
import os
import socket

from django.urls import path
from rest_framework import status
from rest_framework.response import Response

from karrio.server.core.views.api import APIView
import karrio.server.manager.models as models

logger = logging.getLogger(__name__)
DRUCKER = os.environ.get("STC_ZEBRA_PRINTER", "").strip()


def _fehler(text, code):
    return Response({"errors": [{"message": text}]}, status=code)


class ZebraDruck(APIView):
    def post(self, request, pk: str):
        if not DRUCKER:
            return _fehler("Kein Zebra-Drucker eingerichtet (STC_ZEBRA_PRINTER).", status.HTTP_404_NOT_FOUND)

        sendung = models.Shipment.access_by(request).filter(pk=pk).first()
        if sendung is None:
            return _fehler("Sendung nicht gefunden.", status.HTTP_404_NOT_FOUND)

        zpl = next((d for d in (sendung.extra_documents or [])
                    if isinstance(d, dict) and d.get("category") == "zpl_label" and d.get("base64")), None)
        if zpl is None:
            return _fehler("Für diese Sendung liegt kein ZPL vor (Etikett vor der Umstellung erstellt?).",
                           status.HTTP_409_CONFLICT)

        host, _, port = DRUCKER.partition(":")
        try:
            daten = base64.b64decode(zpl["base64"])
            with socket.create_connection((host, int(port or 9100)), timeout=10) as verbindung:
                verbindung.sendall(daten)
        except Exception as exc:
            logger.warning("STC-Zebra: Druck an %s fehlgeschlagen: %s", DRUCKER, exc)
            return _fehler(f"Drucker {host} nicht erreichbar ({exc.__class__.__name__}).",
                           status.HTTP_502_BAD_GATEWAY)

        logger.info("STC-Zebra: Sendung %s an %s gedruckt (%d Bytes)", sendung.pk, host, len(daten))
        return Response({"printed": True, "printer": host, "bytes": len(daten)}, status=status.HTTP_200_OK)


urlpatterns = [
    path("v1/stc/shipments/<str:pk>/zebra", ZebraDruck.as_view(), name="stc-zebra-print"),
]
