# FBForge Connect

> **Hinweis:** FBForge Connect ist für Entwicklungs-, Test- und Integrationszwecke vorgesehen.

<img src="frontend/src/assets/test-client.png" alt="" width="80" height="80">

Open-Source-Desktop-Client für FIT-Connect. Kein offizielles Produkt der FITKO.
Für Windows x64. [Version 0.4.1 herunterladen](https://github.com/FBForge/fbforge-connect/releases/tag/v0.4.1)
· [Schnellstart](https://fbforge.de/connect/hilfe/0.4/start)
· [Versionshinweise](RELEASE_NOTES.md)

## Update von 0.4.0

Meldet die App ein ungültiges Update-Manifest, schließen Sie die Anwendung und
installieren Sie das [signierte Windows-Setup](https://github.com/FBForge/fbforge-connect/releases/download/v0.4.1/FBForge.Connect_0.4.1_x64-setup.exe)
einmalig über die vorhandene Version. Eine Deinstallation ist nicht erforderlich.
Bei der Upgrade-Prüfung blieben die gespeicherten Profile erhalten.

## Funktionen

- Einreichungen und Antworten über API v2/v3 senden, empfangen und prüfen.
- JSON/XML und Anlagen ansehen, Nachrichten gesammelt herunterladen und annehmen.
- Profile und Schlüssel geschützt speichern. Vorgänge gespeicherter Profile bleiben standardmäßig dauerhaft erhalten.
- Event Logs prüfen, v3-Destinations verwalten und BPMN-Nachrichten auswählen.
- Öffentliche Zustellpunkt-Konfiguration im Profil sichern, als JSON ohne Passwort exportieren und für neue oder bestehende Destinations wiederverwenden. Private Schlüssel bleiben im Profil.
- Tests an einer Stelle vorbereiten, durchführen und auswerten, mit Profilzuordnung und gespeichertem Fortschritt.
- Eigene JSON-Antwortschemas erstellen, im Profil speichern und anhand der URI automatisch verwenden. Schemata und erwartete Inhalte vergleichen.
- Optional lokal mit ClamAV oder einer eigenen ClamAV-/ICAP-Gegenstelle scannen.
- Bei Bedarf einen HTTP-Proxy und ausdrücklich freigegebene zusätzliche CA-Zertifikate unter „Einstellungen → Netzwerk und Proxy“ einrichten.
- Neue stabile Versionen finden und signierte Updates nach Bestätigung installieren.

Unterstützt werden **FIT-Connect TEST, STAGE und PROD**. STAGE und PROD benötigen
V-PKI-Zertifikate mit vollständiger Kette. PROD-Aktionen wirken auf echte Daten
und werden zusätzlich bestätigt. Verwenden Sie für Tests fiktive Daten.

## Installation

1. Laden Sie das signierte [Windows-Setup](https://github.com/FBForge/fbforge-connect/releases/latest) herunter und starten Sie es. Java ist enthalten. Für die Installation ohne Internet entpacken Sie das Offline-Paket mit WebView2 und starten das enthaltene Setup.
2. Wählen Sie für erste Versuche TEST und verbinden Sie sich mit Ihren TEST-Zugangsdaten.
3. [Senden Sie eine Einreichung](https://fbforge.de/connect/hilfe/0.4/send) oder [prüfen Sie eine Nachricht](https://fbforge.de/connect/hilfe/0.4/receive).

Die [Anleitung für 0.4](https://fbforge.de/connect/hilfe/0.4/start) und das
[Wiki](https://github.com/FBForge/fbforge-connect/wiki/Version-0.4) verwenden
dieselbe [Quelle](docs/guide/). [Ältere Anleitungen](https://fbforge.de/connect/hilfe)
bleiben verfügbar.

[Versionshinweise](RELEASE_NOTES.md) · [Lokal bauen](BUILDING.md) ·
[Mitwirken](CONTRIBUTING.md) · [Issues](https://github.com/FBForge/fbforge-connect/issues) ·
[Sicherheit](SECURITY.md) · [Weitere Planung](ROADMAP.md)

## Lizenz

[EUPL-1.2](LICENSE). Siehe auch [Drittanbieter-Lizenzen](THIRD_PARTY_NOTICES.md).
