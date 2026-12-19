# Abnahme von FBForge Connect 0.4.1

[Release vom 18. Dezember 2026](https://github.com/FBForge/fbforge-connect/releases/tag/v0.4.1)
für Windows x64, basierend auf [Commit 0263f96](https://github.com/FBForge/fbforge-connect/commit/0263f964187a1a4df5ca15f64a94bde0325ca047).

| Prüfung | Ergebnis |
| --- | --- |
| [Windows-Validierung](https://github.com/FBForge/fbforge-connect/actions/runs/50144598386) | Standard- und Offline-Setup, Upgrade von 0.4.0 mit Profilerhalt, NVDA und lesende TEST-Aufrufe bestanden. |
| [Live-Abnahme](https://github.com/FBForge/fbforge-connect/actions/runs/50152162322) | Alle 16 Gruppen der installierten Oberfläche bestanden. Geprüft wurden unter anderem Versand und Empfang über v2 und v3, Antwortschemas, Testserien und die lokale Scanner-Integration. |
| [Signierung und unabhängige Paketprüfung](https://github.com/FBForge/fbforge-connect/actions/runs/50155209148) | Beide Installer wurden signiert und separat geprüft. |
| [Release-Pakete](https://github.com/FBForge/fbforge-connect/actions/runs/50358863297) | Die geprüften Pakete, Signaturen, Prüfsummen und das Update-Manifest wurden dem Entwurf hinzugefügt. |

## Grenzen der Prüfung

Die Live-Abnahme verwendete fiktive Daten in FIT-Connect TEST. Für STAGE
und PROD lässt sich daraus keine Freigabe ableiten.

Nach Veröffentlichung wurden das öffentliche [Update-Manifest](https://github.com/FBForge/fbforge-connect/releases/download/v0.4.1/latest.json),
die Download-Adresse, die SHA-256-Prüfsumme und die Signatur einschließlich der
Versionsbindung geprüft. Ein vollständiger Update-Durchlauf in einer installierten
App bis zum Neustart ist damit nicht belegt. Bei der Manifest-Fehlermeldung
in 0.4.0 hilft das [manuelle Upgrade](../../README.md#update-von-040).

## Frühere Nachweise

Die [früheren Prüfberichte](https://github.com/FBForge/fbforge-connect/blob/v0.4.1/docs/design-review/README.md)
und das [Arbeitsprotokoll zu 0.4.0](https://github.com/FBForge/fbforge-connect/blob/v0.4.1/docs/plans/RELEASE_0.4.0_STABILIZATION.md)
sind im Release-Tag archiviert. Für neue Versionen gilt der [Release-Ablauf](../../RELEASING.md).
