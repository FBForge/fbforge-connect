# Sicherheit

## Sicherheitslücken melden

Über [GitHub Private Vulnerability Reporting](https://github.com/FBForge/fbforge-connect/security/advisories/new)
melden, nicht in öffentlichen Issues. Version, Betriebssystem und Reproduktion
angeben. Keine Secrets, privaten Schlüssel oder echten Antragsdaten mitsenden.

## Speicherung und Exporte

Zugänge und Schlüssel bleiben ohne gespeichertes Profil in der Sitzung.
Gespeicherte Profile, Schlüssel, Vorgänge, Testpakete, Testabläufe, Integrationstests, Testserien, Durchläufe und
Profil-Arbeitsdaten schützt Windows-DPAPI für das Benutzerkonto. Vorgänge
gespeicherter Profile werden standardmäßig dauerhaft aufbewahrt. Die Auswahl
lässt sich pro Profil und API abwählen. Tokens werden nicht gespeichert.
Profilsicherungen enthalten weder Vorgänge noch Profil-Arbeitsdaten.

Zustellpunkt-Sicherungen enthalten ausschließlich die öffentliche Konfiguration
und die öffentlichen Schlüssel aus der authentifizierten Destination API v3.
Private Schlüssel, Profil-Zugangsdaten, Tokens und Antragsinhalte sind ausgeschlossen.
Lokale Kopien bleiben an Profil und Umgebung gebunden und mit Windows-DPAPI geschützt.
Der portable JSON-Export im Format v2 benötigt kein Passwort. Importierte Dokumente
werden größenbegrenzt und streng auf zulässige öffentliche Daten geprüft. Ein
Import verändert keinen Zustellpunkt. Serveränderungen benötigen Vorschau und
Bestätigung. Ein Callback-Secret liefert die API nicht zurück und muss bei Bedarf
neu vergeben werden.

Lokale Sicherungen des unveröffentlichten Formats v1 werden beim Lesen bereinigt
und ohne private Schlüsselkopien erneut geschützt gespeichert. Der eigentliche
Schlüsselbestand im Profil bleibt erhalten. Alte verschlüsselte Exportdateien
werden nicht als öffentliche JSON-Konfiguration importiert.

Inhaltsdownloads und exportierte Testpakete, Abläufe, Konfigurationsvorlagen und Berichte sind unverschlüsselt.
Ergebnisexporte nehmen verglichene Feldwerte erst nach ausdrücklicher Auswahl auf.
Sie bleiben beim Löschen eines Profils bestehen. DPAPI schützt nicht vor Schadsoftware
unter demselben Benutzerkonto. Die Vorgangsablage ist kein revisionssicheres Archiv.
Löschen garantiert kein physisches Überschreiben. Abmelden widerruft ausgestellte Tokens nicht.

Konkrete SDK-Fehler beim Empfang und beim Event Log bleiben mit Prüfphase und
Fehlertyp im lokalen Verlauf der letzten 100 technischen Aufrufe sichtbar.
Erkennbare Zugangsdaten, Schlüsselmaterial und Parser-Quelltextauszüge werden
entfernt. SDK-Meldungen können weiterhin Nachrichtenkennungen oder andere Angaben
aus der Verarbeitung enthalten. Vor dem Kopieren oder Teilen prüfen.
Der standardmäßige Diagnoseexport übernimmt diese Meldungstexte nicht.

## Schutzgrenzen

- Keine allgemeinen HTTP-, Shell- oder Dateisystemrechte im Renderer. Schreibaktionen
  benötigen Bestätigung. Ungewisse Übertragungen werden nicht automatisch wiederholt.
- Umgebungswechsel beendet Sitzungen. Profile und Vorgänge bleiben ihrer Umgebung
  und API zugeordnet. STAGE/PROD benötigen V-PKI-Kette und Sperrprüfung nach SDK-Vorgaben.
  Selbstsignierte Destination-Schlüssel sind nur in TEST erlaubt. PROD-Schreibaktionen
  benötigen zusätzlich eine native Bestätigung. Der Server prüft Berechtigungen.
- Öffentliche Schemaquellen benötigen Freigabe und erhalten Schema-URIs. Die optionale
  FIM-Abfrage überträgt LeiKa-Kennungen, keine Zugangsdaten oder Fachdaten.
  Gespeicherte manuelle Proxy-Anmeldedaten sind ausschließlich im manuellen Modus
  für den konfigurierten Proxy verfügbar. System- und Direktmodus übernehmen diese
  Zugangsdaten nicht. Die Schemaabfrage verwendet sie nur beim CONNECT zum Proxy.
  Ein konfigurierter Proxy bestimmt die Tunnel-Zielauflösung und muss vertrauenswürdig sein.
  Zusätzliche öffentliche CA-Zertifikate erweitern nach ausdrücklicher Freigabe
  ausschließlich das HTTPS-Vertrauen von FBForge Connect. Normale Vertrauensanker
  und Hostnamenprüfung bleiben aktiv. Inaktive Ergänzungen gewähren kein Vertrauen.
  Diese Freigabe ändert weder V-PKI-Vertrauensanker noch die Signaturprüfung von
  Scannerpaketen und Virendatenbanken.
  Schemaauswertung und Provenienzaufbau bleiben durch Eingabe- und Operationsgrenzen begrenzt.
- Kryptografisch geprüfte Inhalte bleiben trotz Schemaabweichung lesbar. Einzelannahme
  benötigt dann eine ausdrückliche Bestätigung im App-Dialog. Die Sammelannahme erlaubt
  Schemaabweichungen nur nach gesonderter Auswahl. Der native Schreibpfad prüft die
  Bestätigung für den aktuellen Versuch. Der Host bindet `schema-violation` mit `instance: data` aus
  dem gespeicherten Prüfnachweis an die Annahme. Andere Prüffehler bleiben gesperrt.
  Hash-, Signatur-, Zertifikats- und Entschlüsselungsfehler blockieren die Freigabe.
  Eine technische Prüfung ersetzt keine fachliche Entscheidung.
- Optionaler lokaler ClamAV läuft auf Loopback als eigener Benutzerprozess und endet
  mit der App. Engine-Dateien sind festgelegt, CVD-Datenbanken signiert. Downloads
  und automatische Signaturupdates benötigen Zustimmung. Vor dem Austausch werden
  Versionsnummer und Erstellzeit aller drei Datenbanken auf Rückschritte geprüft.
  Offline-Bestände altern.
- Eigene ClamAV-/ICAP-Dienste erhalten entschlüsselte Inhalte über unverschlüsseltes
  TCP und benötigen ein vertrauenswürdiges lokales oder anderweitig geschütztes Netz.
  Metadaten-/Fachdatenfunde, Zeitlimits und unvollständige Scans blockieren die Freigabe.
  Anlagenfunde sperren die betroffenen Dateien. Geprüfte übrige Inhalte bleiben lesbar.
  Einzelannahme bestätigt die gesamte Nachricht mit signierten Anlagenproblemen und
  zusätzlicher Bestätigung. Sammelannahme und vollständiger Export bleiben gesperrt.
  Kein Sanitizing oder zusätzliche dauerhafte Quarantäne. Kein Fund ist keine Sicherheitsgarantie.

## Anwendungsupdates

GitHub erhält bei der abschaltbaren Suche IP-Adresse und Updater-Kennung, keine
FIT-Connect-Zugangsdaten oder Fachdaten. Fehlgeschlagene Suche gilt nicht als
Aktualitätsnachweis. Der manuelle Download bleibt verfügbar.

Nur neuere stabile Windows-x64-Pakete aus dem eigenen Repository werden angeboten:
HTTPS, begrenzte Downloads/Weiterleitungen und Paket-/Versionssignaturprüfung.
Authenticode und unabhängige Release-Prüfung bleiben erforderlich. Installation
benötigt native Zustimmung. Laufende Kernaufrufe und offene Exporte blockieren sie.
Gespeicherte Schlüssel werden vorher gesichert. Ungespeicherte Entwürfe und
Sitzungsschlüssel müssen selbst gesichert werden.

Der öffentliche Prüfschlüssel ist hinterlegt. Ohne gültigen Prüfschlüssel bleibt
der Updater deaktiviert. Den privaten Schlüssel außerhalb von Git aufbewahren.
Verlust oder Kompromittierung erfordert einen Migrationsablauf. Schlüssel-Einrichtung
und signierte Update-Abnahme: [RELEASING.md](RELEASING.md#update-signierung-einmalig-einrichten).

## Bekannte Abhängigkeitsbefunde

Stand des Abgleichs: 11. Dezember 2026. `npm audit --omit=dev` meldet für den
aktuellen Lockfile keine bekannten npm-Schwachstellen in Laufzeitabhängigkeiten.
Die Entwicklungsabhängigkeit `cross-spawn` wurde gezielt von 7.0.6 auf 7.1.1
aktualisiert. Damit entfallen die npm-Befunde `GHSA-ghv9-86vm-4v8m`,
`GHSA-m6qr-m48x-3xhh` und `GHSA-w3gc-668g-rf8f` zur Windows-Befehlsausführung.
Der vollständige npm-Abgleich meldet zwölf niedrige Befunde und keine mittleren,
hohen oder kritischen Befunde. Sie betreffen `minimatch`
([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)) und
davon abhängige Entwicklungswerkzeuge. Eine ausnutzbare Eingabe im konkreten
Buildablauf ist damit nicht belegt.

34 Paket-/Versionspaare aus den frisch gebauten Maven-Laufzeitarchiven wurden
gegen OSV abgeglichen, einschließlich SDK 3.6.1/4.0.1. Es gab keine Treffer.
Alle 521 Registry-Paare des Rust-Lockfiles wurden ebenfalls abgeglichen und
anschließend die Windows- und Linux-Zielbäume mit normalen und Build-Abhängigkeiten
aufgelöst. Das ist ein Meldungsabgleich mit statischer Anwendbarkeitsprüfung,
kein vollständiger Sicherheitsscan oder Nachweis nativer Windows-Ausführung.
Lockfiles und Actions-Versionen bleiben festgelegt. JDK, WebView2, Maven-Buildplugins
und die gebündelte ClamAV-Engine sind durch diesen Paketabgleich nicht bewertet.

- Die bisherigen Werkzeugbefunde `GHSA-g3hv-75wg-m249` für `minimatch 10.2.6`
  und `GHSA-3g3m-2fjr-6pw4` für `glob 13.0.6` bleiben mit `minimatch 11.0.13`
  und `glob 14.0.6` behoben. Version 0.4.1 aktualisiert außerdem den
  Entwicklungsserver auf Vite 8.4.4 und semver auf 7.8.6.
  Der npm-Abgleich bewertet weder Maven- noch Rust-Abhängigkeiten.
- `serde_json` wurde nach Freigabe gezielt von 1.0.154 auf 1.0.157 aktualisiert.
  [RUSTSEC-2026-0650](https://rustsec.org/advisories/RUSTSEC-2026-0650.html)
  betrifft das Einlesen manipulierter JSON-Daten mit aktiver `raw_value`-Funktion,
  die Tauri auch unter Windows einschaltet. Die öffentliche Zustellpunkt-Sicherung
  wird vor ihrer fachlichen Validierung in JSON-Werte eingelesen. Eine Größen-
  oder nachgeschaltete Tiefenprüfung schließt diesen Parserfehler nicht aus.
  Eine begrenzte Regression am echten Sicherungsmodell weist verschachtelte
  RawValue-Marker mit der alten Version nach und lehnt sie mit 1.0.157 ab.
  Die Testkonfiguration aktiviert dafür dieselbe Parserfunktion wie das Produkt.
  Die gezielte OSV-Abfrage für 1.0.157 lieferte keine Meldung. Die native
  Windows-Kompilierung und installierte Abnahme des neuen Stands bleiben erforderlich.
- `url 2.5.8` hat ein Versionsmatch zu
  [RUSTSEC-2026-0592](https://rustsec.org/advisories/RUSTSEC-2026-0592.html).
  Die Meldung setzt Origin-Auswertung verschachtelter `blob:`-URLs voraus.
  In den Produktquellen und 16 aufgelösten Consumerquellen wurde kein Aufruf
  von `Url::origin()` oder `url::quirks::origin()` gefunden. Ein erreichbarer
  Windows-Angriffspfad ist damit nicht belegt. Bei Updates erneut prüfen.
- Die [Cookie-Meldung](https://github.com/rwf2/cookie-rs/security/advisories/GHSA-8wcq-xq25-7fhm)
  für 0.18.2 schließt Windows ausdrücklich aus. Ab 0.4.1 verwenden wir cookie 0.18.4. Der Hinweis zu `rustix 1.1.5`
  betrifft Unix-Attribute und erscheint nicht im aufgelösten Windows-Zielbaum.
  `chrono` ist auf beiden geprüften Zielen inaktiv.
- Der aktuelle OSV-Bereich für `GHSA-qwgh-2vcv-g2f7` umfasst
  `block-buffer >=0.11.0,<0.12.1`. Die verwendete Version 0.10.4 hat kein Match mehr.
- Linux-RustSec-Hinweise für `glib`, `proc-macro-error`, `zbus_names`, `zvariant` und
  `zvariant_derive` bleiben offen. Diese Pakete werden im Windows-Build nicht verwendet.
  Für glib 0.18.5 aus dem GTK-3-Abhängigkeitsbaum von Tauri gibt es für
  Dependabot #1 keine korrigierte 0.18.x-Version.
  Linux wird derzeit nicht unterstützt. Diese Einordnung wurde anhand der
  aufgelösten Zielbäume erneuert und ersetzt keinen Windows-Lauf.
