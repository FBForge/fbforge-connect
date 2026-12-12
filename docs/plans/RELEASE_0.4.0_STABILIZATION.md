# Connect 0.4.0: lokaler Reparaturstand

Ausgangsstand: `release/0.4.0` bei `d29ad6e`.
Ziel: lokal prüfbarer Windows-Kandidat, danach bewusste Übernahme und Veröffentlichung.
Die bisherige Release-Historie und veröffentlichte Tags bleiben erhalten.

## Lokale Historie und spätere Übernahme

Der neue Branch fasst die 73 bisherigen Release-Commits und die Reparaturen in
drei sachliche Schritte zusammen: bisherige 0.4.0-Funktionen bis `ba26dba`,
SDK-/Scanner- und Destination-Stabilisierung sowie CI-Nachweise mit Testanleitung.
`release/0.4.0` bleibt unverändert bei `d29ad6e`; dadurch bleiben die ursprünglichen
Commits und ihre CI-Zuordnung nachvollziehbar. Kein Force-Push und kein Main-Merge.

Ein zusätzlicher, separat freigegebener Werkzeug-Commit aktualisiert
`cross-spawn` im Lockfile von 7.0.6 auf 7.1.1. ESLint und c8 verwenden dieselbe
aktualisierte Instanz. Direkte Abhängigkeiten und weitere Paketversionen bleiben
unverändert.

Nach erfolgreichem Test diesen Reparaturbranch nach Main übernehmen. Der bisherige
PR #23 verweist weiterhin auf den alten Branch und enthält diese Reparaturen nicht.
Die macOS-Arbeit gehört weiter zu 0.5.0. Nach der Übernahme nur deren 16 eigene
Commits seit `ba26dba` auf den neuen Main-Stand übertragen; die bereits gebündelten
0.4.0-Commits nicht noch einmal abspielen.

## Ursachen und Korrekturen

- Java ergänzt `verification` in Destination-Ergebnissen und überträgt das Feld
  auch mit `null`. Der Rust-Journalspeicher akzeptierte nur das alte Format.
  Die begrenzten Phasen-/Feldkennungen werden jetzt auch dort validiert;
  alte Einträge bleiben lesbar. Unbekannte Felder und Rohdaten bleiben verboten.
- Die Destination API lässt `senderAccessRestricted` weg oder liefert `null`,
  wenn die Beschränkung deaktiviert und beide Absenderlisten leer sind.
  Die Bestätigung erkennt genau diese Darstellung als gleichwertig an.
  Aktivierte Beschränkungen, erhaltene Absender und widersprüchliche Antworten
  dürfen weiterhin keinen Erfolg melden. Ein ungewisser PATCH wird nie wiederholt.
- Ein neuer Vertragstest gibt Ergebnisse der echten Java-Engine an denselben
  Rust-Journalspeicher wie das Produkt weiter. Windows prüft zusätzlich DPAPI.
  Java-/SDK-Änderungen lösen deshalb auch die nativen CI-Prüfungen aus.
- Die Signierung verlangt zusätzlich zur Windows-Validierung einen erfolgreichen
  vollständigen Live-Nachweis für genau denselben Commit und Validierungslauf.
  Er ist zusätzlich an Validierungsversuch, unveränderliche Artefakt-ID und
  Archiv-Prüfsumme gebunden. Teilprüfungen, alte Nachweise, andere Quellen und
  frühere Laufversuche reichen nicht.

## Abnahmekriterien und Reihenfolge

1. Journal- und SDK-Regressionen müssen vor der Korrektur fehlschlagen und danach
   bestehen. Vorhandene Java-, Node- und Rust-Prüfungen sowie Produktionsbuild,
   Lint, Typprüfung und Formatter müssen weiter bestehen.
2. Auf Windows Änderungen zunächst einzeln und gemeinsam prüfen: Routing ändern,
   Absenderbeschränkung setzen, Callback und Kontakt-CC ergänzen, danach wieder
   entfernen. Vorschau, Abbruch, Bestätigung und Historie nach Neustart prüfen.
   Ebenso eigene Antwortschemas und öffentliche Destination-Sicherungen prüfen.
3. Für den endgültigen Commit Standard-/Offline-Installer, Upgrade von 0.3.0,
   Profilerhalt, Scanner und NVDA validieren. Die vollständige Live-Abnahme läuft
   mit genau diesem Installer und allen 16 UI-Gruppen. Erst anschließend signieren.

## Lokale Prüfungen

Im Repository-Hauptverzeichnis, mit den bestehenden Werkzeugen und Lockfiles:

```sh
./engine/mvnw -f engine/pom.xml --batch-mode verify
cargo +1.99.0 test --manifest-path desktop/native-contracts/Cargo.toml --locked
cargo +1.99.0 run --manifest-path desktop/native-contracts/Cargo.toml --locked --example destination-journal-contract -- engine/host/target/destination-journal-contract.json
npm test
npm run lint
npm run format:check
npm run licenses:check
npm run build:frontend
npm run stage:engine
npm run test:engine
```

Unter Windows den Maven-Aufruf durch `engine\mvnw.cmd -f engine/pom.xml --batch-mode verify`
ersetzen. Der Java-Build erzeugt die synthetischen Vertragssnapshots unter `target/`;
sie werden weder eingecheckt noch mit der Anwendung ausgeliefert.
Der vollständige native Desktop-Test und die installierte Live-Abnahme bleiben
Windows-Prüfungen. Lokale Linux-Ergebnisse ersetzen sie nicht.

Ausgeführt am 9. Dezember 2026: Maven `verify` mit 316 bestandenen Tests,
149 bestandene Rust-Verträge, 13 bestandene Browserregressionen für
Destination-Verwaltung und Sicherungen sowie Produktionsbuild und Bundleprüfung.
Die neuen SDK-, Journal- und CI-Vertragsregressionen wurden vor der jeweiligen
Korrektur fehlschlagend ausgeführt. Die Windows-Abnahme des neuen Stands steht aus.

Nach dem Werkzeugupdate auf `cross-spawn 7.1.1` bestehen
`npm run test:coverage:node` mit 435 Tests bei sechs Windows-Ausnahmen,
`node scripts/coverage-summary.mjs node` mit 57,94 % Zeilen und 85,93 % Zweigen
sowie Produktionsbuild, Lint, Typ- und Größenprüfung und Formatprüfung.
`npm audit` meldet keine cross-spawn-Befunde und keine hohen oder kritischen
Befunde mehr. Die niedrigen Entwicklungsbefunde bleiben in `SECURITY.md` aufgeführt.

## Aufbewahrte Nachweise vor der Reparatur

| Lauf | Aussage |
| --- | --- |
| [Windows 48095871661](https://github.com/FBForge/fbforge-connect/actions/runs/48095871661) | Erfolgreiche Standard-/Offline-Installation, Upgrade, Scanner und NVDA für den alten Stand `d29ad6e`. |
| [Live 48105951774](https://github.com/FBForge/fbforge-connect/actions/runs/48105951774) | Drei UI-Gruppen scheitern mit `vault_invalid`; kein Nachweis für den reparierten Kandidaten. |
| [Live 48045534377](https://github.com/FBForge/fbforge-connect/actions/runs/48045534377) | Entfernte Einstellungen im Server-Lesevergleich korrekt, aber weiterhin `uncertain`. |
| [Journal 48116574042](https://github.com/FBForge/fbforge-connect/actions/runs/48116574042) | Gezielte Windows-Prüfung des übernommenen Journalfixes auf dem früheren Diagnosebranch. |

Alte fehlgeschlagene und abgebrochene Actions-Läufe dürfen nach ausdrücklicher
Freigabe entfernt werden. Erfolgreiche Läufe, dokumentierte Nachweise und die
jüngsten Diagnoseergebnisse bleiben erhalten. Keine automatische Löschroutine.

Am 9. Dezember 2026 wurden nach ausdrücklicher Freigabe 42 alte fehlgeschlagene
oder abgebrochene Läufe entfernt. Die Auswahl wurde gegen Verweise aller lokalen
und Remote-Branches sowie Tags geprüft. Die anschließende Kontrolle bestätigt
146 verbleibende Läufe einschließlich aller zuvor erfolgreichen Läufe und der
oben aufgeführten Release-Nachweise.

## Releaseprüfung am 11. Dezember 2026

### Festgelegter Umfang und Historie

Freigegebene Releasebasis ist der Dev-Stand einschließlich SenderReference:
`dev/0.4.0-metadata-references`, Ausgangscommit `14ef00f`. Hinzu kommen das
ausdrücklich freigegebene Parserupdate, die ergänzte Live-Abnahme und die
aktualisierte Dokumentation. SenderReference gilt ausschließlich für API v2
mit SDK 3.6.1. API v3 mit SDK 4.0.1 erhält diese Erweiterung nicht.

Der lokale Kandidat `fix/release-0.4.0-final` bündelt den vollständigen Stand in
vier thematischen Commits auf dem veröffentlichten Main-Ausgangsstand:
0.4-Funktionen, Produktkorrekturen einschließlich Parserupdate, CI-/Live-Abnahme
und Dokumentation. Autoren- und Commitzeiten stammen vom tatsächlichen Erstellen
am 11. Dezember 2026. Der Dev-Branch bewahrt die vorherigen Einzelcommits.
Der alte Release-Branch und PR #23 bei `d29ad6e` bleiben historische Nachweise.
Stabilization bleibt bei `fdb1e75` und enthält die zuvor übernommenen Schemafixes,
aber weder SenderReference noch das heutige Parserupdate.
Für ein Release deshalb ausschließlich den neuen vollständigen Kandidaten verwenden.

### Durch Codex ausgeführte Prüfungen

Die folgenden Ergebnisse wurden auf Linux/WSL mit vorhandenen Werkzeugen erzielt.
Die Browser ersetzen die native Grenze durch Test-Fixtures. Meldungen einzelner
Fixturetests über eine „installierte“ Oberfläche sind kein Windows-Installationsnachweis.

| Prüfung | Ausgeführter Befehl | Ergebnis |
| --- | --- | --- |
| Java einschließlich beider echter SDK-Adapter | `./engine/mvnw -f engine/pom.xml --batch-mode -Pcoverage clean verify` | 316 Tests, keine Fehler, Build erfolgreich. |
| Java-Abdeckung und Mindestwerte | `node scripts/coverage-engine.mjs` und `node scripts/coverage-summary.mjs engine` | 83,78 % Zeilen, 64,95 % Zweige, bestanden. |
| Node einschließlich Release-/Signierverträge | `npm run test:coverage:node` und `node scripts/coverage-summary.mjs node` | 444 bestanden, sechs Windows-Ausnahmen, keine Fehler. 57,95 % Zeilen, 86,06 % Zweige. |
| Vollständige Browserprüfung mit festgelegten öffentlichen Schemata | `npm run test:coverage:ui` und `node scripts/coverage-summary.mjs browser` | 340 bestanden. 83,65 % Zeilen, 72,70 % Zweige. |
| Native Verträge nach Parserupdate | `cargo +1.99.0 test --manifest-path desktop/native-contracts/Cargo.toml --locked --offline` | 151 bestanden. Keine echte DPAPI-Ausführung unter Linux. |
| Echter Java-/Rust-Journalvertrag | `cargo +1.99.0 run --manifest-path desktop/native-contracts/Cargo.toml --locked --offline --example destination-journal-contract -- engine/host/target/destination-journal-contract.json` | Bestanden mit frisch erzeugten Java-Ergebnissen. |
| Native Prüfwerkzeuge | `cargo +1.99.0 test --manifest-path desktop/native-contracts/Cargo.toml --locked --offline --example coverage-source` sowie `--example profile-checkpoint` | Drei Tests zur Abdeckungsinventur und ein Profilfixture-Test bestanden. |
| Rustformatierung | `cargo +1.99.0 fmt --manifest-path desktop/Cargo.toml --all -- --check` sowie mit `desktop/native-contracts/Cargo.toml` | Bestanden. |
| Frontendqualität | `npm run lint`, `npm run format:check`, `npm run licenses:check` | Bestanden, einschließlich Typ- und Größenprüfung. |
| Produktionsbundle | `npm run build:frontend` und `npm run test:bundle` | Bestanden. Haupt-JavaScript etwa 486,08 kB bei 500.000 Byte Budget. |
| Paketierte Java-Laufzeit | `npm run stage:engine` und `npm run test:engine` | Ein Prozess prüft v2/v3 und beendet sich korrekt bei EOF. |
| npm-Meldungen | `npm audit --json` und `npm audit --omit=dev --json` | Zwölf niedrige Entwicklungsbefunde, keine mittleren/hohen/kritischen npm-Befunde. Laufzeit: null. |
| Scanner-Versionsabgleich | `python3 scripts/scanner/check-upstream.py` | Festgelegtes ClamAV 1.5.5 aktuell, kein Komponentendownload. |

Die Mindestwerte wurden nicht abgesenkt. Native Abdeckung konnte lokal nicht
erneuert werden, weil `cargo-llvm-cov` und die LLVM-Werkzeuge nicht installiert
sind. Es wurden keine zusätzlichen Werkzeuge installiert. Die festgelegten
Windows-Abdeckungsgates bleiben vor dem Release auszuführen.

### Geprüfte Funktionen und korrigierte Lücken

| Bereich | Beleg und Grenze |
| --- | --- |
| SenderReference | SDK-Regression prüft die tatsächlichen verschlüsselten/entschlüsselten v2-Metadaten. Browser prüfen Eingabe, unveränderliche Bestätigung, v3-Ausschluss und Kontextwechsel. Native Verträge prüfen Testpakete. Die installierte Live-Abnahme setzt jetzt eine Referenz im vorhandenen v2-Durchlauf und prüft sie nach Empfang in `metadata.json`. Der echte Windows-Lauf steht aus. |
| Beispielentwürfe | Die gemeldeten vollständigen JSON-Schemata 203/2 und 183/2 wurden bereits in der echten Browseroberfläche mit dem Beispielworker erzeugt und unabhängig mit `jsonschema`/Formatprüfung validiert, jeweils ohne Fehler. Telefon-, IBAN- und BIC-Werte erfüllen ihre Muster. Die Freigabe bleibt beim erneuten Laden erhalten. Dialogfehler bewahren bisherige Fachdaten und Datei. Erneute installierte Windows-Prüfung bleibt offen. |
| Zustellpunkte und Sicherungen | SDK-/Journalvertrag, öffentliche Sicherungen, Entwurf/Vorschau/Abbruch und Kontaktänderung sind lokal geprüft. Echte API-Verwaltung und DPAPI müssen am endgültigen Windows-Paket erneut bestehen. |
| Geführte Tests und Serien | Gesamte Browser- und Node-Suite bestanden, einschließlich gespeicherter Abweichungen, mehrerer Reply-IDs, Abbruch, Profilwechsel und Wiederaufnahme. Echte TEST-Gegenstellen und Neustart im installierten Paket sind noch abzunehmen. |
| Empfang, Antworten, Export und Scanner | Automatisierte lokale Verträge und Browserabläufe bestanden. Reale Signaturen, Serverrechte, Scannerprozesse und native Dialoge sind Bestandteil der ausstehenden Windows-/Live-Abnahme. |
| Sicherheitsupdate | Eine kleine Zwei-Marker-Probe am produktiven Sicherungsmodell reproduziert die betroffene Parserauswertung: 1.0.154 akzeptiert sie, 1.0.157 lehnt sie ab. Keine absichtliche Stacküberlaufprobe. Beide Lockfiles ändern ausschließlich serde_json. |

Der Abhängigkeitsabgleich umfasst 34 tatsächlich gepackte Maven-Paketversionen
ohne OSV-Treffer und die Rust-Registry-Paare. Das serde_json-Problem ist durch
1.0.157 behoben und mit der im Produkt aktiven `raw_value`-Funktion geprüft.
Das verbleibende `url 2.5.8`-Versionsmatch hat nach statischer Consumerprüfung
keinen belegten Windows-Angriffspfad. Linux-Hinweise und die Grenzen der Prüfung
stehen in [SECURITY.md](../../SECURITY.md). Es wurde kein vollständiger
Sicherheitsscan behauptet. Die Codeprüfung war eine statische Prüfung, da native
Codex-Review in dieser Sitzung nicht verfügbar war.

### Dokumentation, Website und Wiki

README, Versionshinweise, Releaseablauf, Sicherheitsbewertung und die zentrale
Hilfequelle wurden aktualisiert. Web- und Wiki-Export erzeugen jeweils 15 Kapitel
und 65 Abbildungen. Die Website wird im separaten, tatsächlichen Repositorycheckout
`../fbforge-website-release-0.4.0` vorbereitet, nicht im alten Deploymentverzeichnis
`../fbforge`. Interne Nachweise bleiben außerhalb des öffentlichen `nginx/`-Baums.

Der erste 0.4-Import überschritt die bestehenden Websitegrenzen von 20 MiB.
Verlustfreie WebP-Renditionen der neuen Abbildungen sparen etwa 4,60 MB.
Alle 65 Bilder haben identische dekodierte RGBA-Pixel, Alpha und Abmessungen.
Der Website-Pakettest besteht damit ohne erhöhte Grenzen: 17.429.745 Byte Archiv,
18.870.508 Byte öffentliche Nutzdaten. `npm test` besteht mit 80 Tests und
45 geprüften Hilfeseiten. `npm run test:browser` besteht mit 210
Barrierefreiheitsprüfungen einschließlich der neuen Pixelvergleiche. Alte Hilfefassungen
und der veröffentlichte 0.3-Status bleiben erhalten. Die Websitebrowserprüfung
umfasst alle neuen Kapitel, Hell-/Dunkelmodus, schmale Ansicht, Suchnavigation,
Bilddekodierung und Barrierefreiheit. Den endgültigen Website-Nachweis und Commit
separat dem Website-Repository zuordnen.

Die HTTP-Prüfung am 11. Dezember ergab: `/` liefert 200, `/connect`,
`/connect/hilfe/0.3/start` und `/connect/hilfe/0.4/start` jeweils 404.
Lokale Vorschau und Quellcode belegen keine erfolgreiche öffentliche Auslieferung.
Die Wiki-Dateien sind nur exportiert, noch nicht in das öffentliche Wiki übernommen.

### Verbleibende Releasegates in Reihenfolge

1. Den endgültigen Kandidaten ausdrücklich zur Remote-Übernahme freigeben und
   vollständige `Checks` einschließlich nativer Windows-Kompilierung, DPAPI und
   beider nativer Abdeckungsgates ausführen. `Windows release validation` muss
   Standard-/Offline-Installer, Upgrade von 0.3.0, Profilerhalt, Scanner und NVDA
   für genau diesen Commit erfolgreich prüfen. Der neue `fix/...`-Branch ist
   für diese Validierung zugelassen, der Dev-Branch nicht.
2. `Real TEST exchange acceptance` ausdrücklich mit TEST-Schreibfreigabe,
   lokalem Scanner und genau dieser erfolgreichen `validation_run` ausführen.
   Vollständige SDK-Matrix und alle 16 UI-Gruppen müssen bestehen, einschließlich
   SenderReference-Rücklese, Sicherungen und Integrationstests. Alte oder teilweise
   erfolgreiche Läufe gelten nicht. STAGE/PROD und deren V-PKI sind damit nicht geprüft.
3. Nach bewusster Übernahme nach Main alle an eine andere SHA gebundenen Nachweise
   erneuern. Signierung akzeptiert einen Main-Nachweis oder einen manuell
   gestarteten Nachweis des exakten Branches `release/0.4.0`, jeweils für dieselbe
   SHA. Ein Lauf vom neuen `fix/...`-Branch reicht hierfür nicht. Der Signier-Runner
   mit Label `fbforge-signing` muss registriert und erreichbar sein. Die lesende
   Repositoryabfrage am 11. Dezember meldete null registrierte Runner.
   Signierung, unabhängige Paketprüfung und Installation des signierten Updates
   bleiben echte Releasegates. Bestehende Schutzregeln nicht lockern.
4. Vor öffentlicher Freigabe Website-Hilfe aus dem endgültigen App-Commit
   übernehmen, öffentliche Routing-/Deploymentursache der 404-Antworten beheben
   und die bekannten App-Links prüfen. Wiki bewusst aktualisieren. Erst nach
   tatsächlicher Veröffentlichung öffentliche Versions-/Downloadmetadaten und
   den Hilfeeinstieg auf 0.4 umstellen.

Bis zum Abschluss dieser lokalen Prüfung wurden keine Remote-Branches geändert,
keine Actions gestartet und keine echten TEST-Nachrichten versandt. Website und
Wiki wurden nicht veröffentlicht.
Der Stand ist lokal geprüft und für die Windows-Abnahme vorbereitet, aber noch
nicht zur Veröffentlichung freigegeben. Die vorhandenen unversionierten Dateien
`build-windows.ps1` und `.github/hooks/impeccable.json` bleiben unverändert und
gehören nicht zum Releasecommit.

### Automatisierte Abnahme nach ausdrücklicher Freigabe

Am 11. Dezember 2026 wurde der Abnahmebranch nach gesonderter Push-/TEST-Freigabe
mit Commit `52a8db8` nach GitHub übertragen. Die vollständigen
[Checks 48857846394](https://github.com/FBForge/fbforge-connect/actions/runs/48857846394)
und die [Windows-Validierung 48857871683](https://github.com/FBForge/fbforge-connect/actions/runs/48857871683)
wurden für genau diesen Commit gestartet. Windows verwendet `offline=true` und
den geprüften signierten 0.3.0-Ausgangslauf `41542584783` für das Upgrade.
Die echten lesenden TEST-Aufrufe und die vollständige Java-Prüfung bestanden.

Der gezielte Journaltest im normalen Windows-CI-Job scheiterte am Shell-Aufruf:
PowerShell zerlegte `-Dsurefire.failIfNoSpecifiedTests=false` in zwei Argumente.
Maven meldete deshalb `Unknown lifecycle phase ".failIfNoSpecifiedTests=false"`.
Die Option steht jetzt vollständig in Anführungszeichen. Die neue Regression
`tests/windows-maven-arguments.test.js` führt die tatsächliche Workflowzeile
gegen eine native Argumentaufzeichnung aus. Sie prüft jede vorhandene Variante
von PowerShell 7 und Windows PowerShell. Der eigentliche Java-/Rust-Vertrag
bleibt als separater nachfolgender CI-Schritt erforderlich.
Unter echtem Windows-Node/Windows PowerShell wurde sie vor der Korrektur
fehlschlagend und danach erfolgreich ausgeführt. Die bisherigen CI-Vertragstests
bestehen weiterhin. Dieser zusätzliche Windows-Test war in den obigen lokalen
Testzahlen noch nicht enthalten.

Nach der Korrektur müssen vollständige Checks und Windows-Validierung für den
neuen Commit erneut erfolgreich sein. Erst dann startet die freigegebene
vollständige Live-Abnahme mit dem zugehörigen Installer, lokalem Scanner und
allen Umfangsschaltern auf `false`. Ein fehlgeschlagener Vorlauf oder ein
ungewisser Workflowstart wird nicht automatisch als Schreibtest wiederholt.
Der Nachweis wird anschließend mit dem vorhandenen
`scripts/ci/check-live-acceptance.py` gegen Commit, Validierungsversuch,
Artefakt-ID und Prüfsumme geprüft. Signierung und Veröffentlichung sind durch
diese Abnahmefreigabe nicht beauftragt.
