# Release vorbereiten und veröffentlichen

[0.3.0](https://github.com/FBForge/fbforge-connect/releases/tag/v0.3.0) enthält auch
die ursprünglich für 0.2.1 vorgesehenen Korrekturen. Der
[Prüfbericht](docs/design-review/README.md) nennt Quellstände, erfolgreiche Läufe
und verbleibende Prüfgrenzen. Der folgende Ablauf gilt für künftige Releases.
Ein erfolgreicher Branch-Test ersetzt keine Freigabe des endgültigen Main-Pakets.

Der lokale Reparatur- und Teststand für 0.4.0 ist in
[docs/plans/RELEASE_0.4.0_STABILIZATION.md](docs/plans/RELEASE_0.4.0_STABILIZATION.md) beschrieben.

Version 0.4.0
enthält die SenderReference-Erweiterung für API v2 und die Korrekturen der
Beispielerzeugung. Browser-Fixtures
prüfen die neuen Integrationstests mit fiktiven Daten. Vor der Freigabe müssen
dieselben Abläufe am Windows-Kandidaten mit echten TEST-Zugängen abgenommen werden.
Dabei auch eine v2/v3-Testserie nach einem Neustart öffnen, gespeicherte Abweichungen
wiederfinden und mehrere unterschiedliche Antworten nach der Annahme im selben
Vorgang nachweisen. Prozessnachrichten bleiben v3 vorbehalten. Alle Serienstarts
und Schreibaktionen müssen weiterhin ausdrücklich erfolgen.

Im installierten v2-Durchlauf eine fiktive Absenderreferenz eintragen, ihren Wert
in der Versandbestätigung prüfen und aus den empfangenen, entschlüsselten
`metadata.json` wieder auslesen. Die regulären Generator- und Browserregressionen
prüfen die Beispielerzeugung. Ein separater Windows-Test der beiden externen
Schema-URLs gehört für 0.4.0 nicht zum vereinbarten Abnahmeumfang.

Der Upgrade-Test darf für die veröffentlichte 0.3.0 auf das dauerhaft gespeicherte
Release-Paket zurückgreifen, wenn dessen Actions-Kopie abgelaufen oder gelöscht
ist. Asset-ID, vollständige Archiv-Prüfsumme und ursprünglicher Signiercommit sind
in `scripts/load-upgrade-baseline.py` festgelegt. Signierlauf, unabhängige
Paketprüfung, Manifest und Windows-Signatur werden weiterhin geprüft. Nach einer
neuen Veröffentlichung diesen geprüften Ausgangsstand ausdrücklich aktualisieren.
Für neue Release-Kandidaten bleiben die zugehörigen Actions-Artefakte erforderlich.
Unsignierte Windows-Testinstaller werden 14 Tage aufbewahrt.

## Live-Abnahme

1. Nach [BUILDING.md](BUILDING.md) bauen und die normalen `Checks` ausführen.
2. `Windows release validation` für den vollständigen Commit starten. Der Workflow
   prüft Installation, Profilerhalt, NVDA und lesende TEST-Aufrufe. Mit `upgrade_run`
   eine geprüfte signierte Vorgängerversion für den Upgrade-Test wählen.
3. `Real TEST exchange acceptance` auf demselben Branch mit `confirm_test_writes=true`,
   `local_scanner=true` und der erfolgreichen Lauf-ID als `validation_run` starten.
   Er installiert genau diesen unabhängig geprüften Kandidaten und bedient seine
   WebView2-Oberfläche samt nativen Dialogen mit echten TEST-Zugängen.

Benötigte Actions-Secrets: `SENDERID`, `SENDERSECRET`, `SENDERDEST`, `SUBSCRIBERID`
und `SUBSCRIBERSECRET`. Der Sender benötigt eine aktive eigene Typ-C-Destination
mit Verwaltungsrechten und bereits freigegebenen Metadatenversionen 2.0.0 und 3.0.0.
Der Subscriber benötigt Destination-Verwaltung und Empfang. Die vorhandene
Sender-Destination wird nicht verändert. Alle Schreibtests verwenden fiktive Daten
und eine eigens angelegte TEST-Destination. Die Sicherungsprobe legt zusätzlich
eine unaktivierte Kopie für den Anlageassistenten und die gemeinsame Bearbeitung an.
Die Kopie wird anschließend gelöscht. Die aktivierte Empfangs-Destination wird
deaktiviert und bleibt bis zum serverseitig vorgegebenen Löschtermin erhalten.
Die früheste Löschung nach `canBeDecommissionedAt` sowie Eigentümer und Zustand
vor einer späteren Löschung erneut prüfen. Schlüssel und Sicherungen werden nicht hochgeladen.

Die Absenderbeschränkungsprobe erlaubt nur die konfigurierte Sender-Destination,
prüft v2/v3 mit leeren Client-Freigaben und nimmt die Beschränkung wieder zurück.
Bearbeitungen betreffen ausschließlich die neue Test-Destination.

| Modus | Umfang |
| --- | --- |
| Ohne `validation_run` | Nur nativer Kern, keine installierte Oberfläche |
| `ui_probe=true` | App-Start, reguläres Fensterschließen mit Neustart und NVDA ohne TEST-Zugänge. Standardmodus: native Dateiexporte, bei lokalem Scanner auch Start und Signaturupdate-Abbruch. Online-Modus siehe unten. |
| `ui_only=true` | Installierter Client mit echter TEST-Verbindung und validiertem Installer. Die separate SDK-Matrix entfällt. Ohne `review_only` läuft die vollständige Oberflächenabnahme. |
| `review_only=true` | Vertiefte Oberflächenprüfung einschließlich Sicherungen, Testserien und gespeicherter Abläufe. Die ersten Standardrunden entfallen. Der native TEST-Austausch bleibt aktiv, sofern `ui_only` nicht gesetzt ist. |
| `base_only=true` | Gezielt die ersten v2/v3-Austauschgruppen, Sammel- und manuelle Empfangsentscheidungen, einzelne Destination-Bearbeitung, lokale Werkzeuge und Proxy-Nutzung nachprüfen. Erfordert `ui_only` und einen validierten Installer. Nicht mit `review_only` oder `ui_probe` kombinierbar. |
| Keine Umfangsbeschränkung | Separate SDK-Matrix und vollständige Oberflächenabnahme des angegebenen Installers |

`ui_only` benötigt eine gültige `validation_run` und ist nicht mit `ui_probe`
kombinierbar. Die Ausgabe benennt den begrenzten Umfang ausdrücklich. Ein Fehler in
der normalen SDK-Matrix bleibt ein Fehler und wird nicht automatisch wiederholt.
Getrennte Läufe helfen, Plattformstörungen von der Client-Abnahme zu unterscheiden.
Unabhängige Funktionsgruppen werden auch nach einem Fehler weiter geprüft.
Der Abschlussbericht nennt bestandene und fehlgeschlagene Gruppen. Bereits ein
Fehler lässt den Gesamtlauf scheitern. Ungewisse Schreibversuche werden nicht wiederholt.

Nur ein vollständiger Lauf mit lokalem Scanner und einem validierten Installer aus
dem exakt gleichen Commit erzeugt das Artefakt `windows-live-acceptance`.
Es enthält ausschließlich Commit, Laufkennungen, Installer-Prüfsumme und Prüfumfang.
Schlüssel, Profile, Nachrichten und Zugangsdaten werden nicht hochgeladen.
Begrenzte Diagnosemodi und Läufe mit abweichendem Testtreiber bleiben möglich,
erzeugen aber keine Signierfreigabe. Die Nachweise werden 14 Tage aufbewahrt.

Mit `online_scanner=true` beginnt die Oberfläche ohne installierte Scanner-Komponente.
Die Abnahme prüft Online-Einrichtung, ausdrücklichen Abbruch und erneuten Versuch.
Zusammen mit `ui_probe=true` prüft sie diese Einrichtung gezielt ohne FIT-Connect-Zugang
oder Test-Destination. Anschließend prüft sie echte NVDA-Sprachausgabe mit dem aktuellen
Testtreiber am selben validierten Installer. Der vollständige Austausch bleibt ein
eigener anschließender Lauf.
Der installierte Client nutzt einen eigenen lokalen CONNECT-Proxy mit künstlichen
Proxy-Zugangsdaten. OAuth und FIT-Connect müssen darüber kommunizieren. TLS bleibt
unverändert geprüft, Tunnelinhalte und Zugangsdaten werden nicht protokolliert.
Ein Testablauf wird nach regulärem Fensterschließen samt Profilzuordnung wiederhergestellt.
Beim ersten App-Start und beim Fortsetzen eines Durchlaufs nach dem Neustart
wartet die Scanner-Abnahme auf den tatsächlich bereiten und aktiven lokalen Scanner. Während des Datenbankstarts bleibt die Inhaltsfreigabe
mit `scanner_busy` gesperrt. Dieser Zustand ist kein erfolgreicher Scan.

Bei unverändertem Produktcode darf ein korrigierter Abnahmetreiber denselben
validierten Installer erneut prüfen. Produktänderungen benötigen eine neue
Windows-Validierung. Der lokale WebView2-Debuggingzugang bleibt im isolierten
CI-Prozess auf Loopback. Auf administrativen Hosted-Runnern werden notwendige
HKLM-Overrides nur für die Client-Kennungen gesetzt und danach entfernt.
Vorhandene Overrides werden nicht überschrieben.

Vor Freigabe die tatsächlich verwendeten Schemata, Umgebungen und Berechtigungen
berücksichtigen. TEST-Nachweise gelten nicht automatisch für STAGE/PROD.
V-PKI benötigt vollständige Ketten und erreichbare Sperrprüfungen. Außerdem prüfen:

- Anmeldung, API-/Profilwechsel und Abbruch bei offenen Entwürfen.
- Versand, Antworten, Annahme/Ablehnung und Downloads mit gültigen und fehlerhaften
  Daten. Fehlgeschlagene oder abgebrochene Downloads dürfen keine Annahme auslösen.
  Vorbereitete Empfangsaktionen gelten höchstens 60 Sekunden.
- Geschützte Aufbewahrung, Sicherung, Neustart, Tastatur, Skalierung und Screenreader.
- Öffentliche Zustellpunkt-Sicherung im Windows-Profil anlegen und nach Neustart
  öffnen. JSON ohne Passwort exportieren und in ein Profil derselben Umgebung
  importieren. Private Felder, beschädigte Dateien und abgebrochene Auswahl prüfen.
  Neue Anlage mit getrennt gewählten Profil-Schlüsseln sowie Bearbeitung einer
  bestehenden eigenen Destination erst nach Vorschau bestätigen. Nach dem Öffnen
  der Sicherungen alle anderen Navigationsbereiche auf fremde Inhalte prüfen.
- Geführte Tests mit externer Gegenstelle und mit beiden Connect-Profilen, Übernahme
  aus Vorgängen, Datensätze, abweichende Inhalte und Anlagen, signierte
  Empfangsbestätigungen, Antwortbezüge und v3-Nachreichungen im selben Case.
  Warten nach Profilwechsel und Abbruch beenden. Durchläufe nach Neustart öffnen,
  fehlgeschlagene Versuche erhalten und gegen eine geschützte Referenz vergleichen.
- Abhängigkeiten einschließlich Maven-, Rust- und Plattformpfaden gegen aktuelle
  Meldungen prüfen und [SECURITY.md](SECURITY.md) aktualisieren.

## Branch und Veröffentlichung vorbereiten

Den jeweiligen Release-Branch nach Prüfung per Pull Request nach `main` übernehmen. Thematische
Commits erhalten. Eine erfolgreiche Windows-Validierung des Release-Branches gilt
auch auf Main, wenn dessen SHA **exakt identisch** ist. Bei Rebase-, Squash- oder
Merge-Commit mit neuer SHA den entstandenen Main-Stand neu validieren. Branchregeln,
erforderliche Prüfungen und Force-Push-/Löschsperren beachten. Veröffentlichte Historie, Pakete und Tags unverändert lassen.

Versionsdateien und [Versionshinweise](RELEASE_NOTES.md) vor der letzten Abnahme
fertigstellen. Danach keine weiteren Änderungen in den freizugebenden Stand aufnehmen.
Ein Entwicklungscommit benötigt weder eine neue Version noch einen leeren Release-Commit.

## Signier-Runner einrichten

- Eigenen Windows-x64-Runner mit Label `fbforge-signing` unter einem separaten
  Benutzer interaktiv starten. Buildwerkzeuge, Windows SDK, lokaler Signaturdienst
  und Zertifikat im Speicher dieses Benutzers müssen verfügbar sein.
  Ein kurzes Arbeitsverzeichnis wie `C:\w` verhindert zu lange GPG-Socketpfade
  beim Scanner-Paketbau. Bei einer vorhandenen `.runner`-Konfiguration deren
  verstecktes Dateiattribut beim Bearbeiten berücksichtigen.
- Environment `windows-signing` mit `FBForge` als einzigem Required Reviewer.
  „Prevent self-review“ bleibt aus, damit der Eigentümer eigene Läufe freigeben kann.
- `WINDOWS_SIGNING_THUMBPRINT` und `WINDOWS_TIMESTAMP_URL` als Repository-Variablen
  setzen. Keine Passwörter oder TOTP-Geheimnisse in GitHub speichern.
- Den passenden privaten Update-Schlüssel lokal bereitstellen, siehe unten.
  Externe Fork-PRs niemals auf dem Signier-Runner ausführen. Runner nur für den
  manuellen Signierjob starten. Workflows müssen dafür im Default-Branch liegen.

## Update-Signierung einmalig einrichten

`desktop/update-public-key.txt` ist die gemeinsame öffentliche Schlüsselquelle für
App, Signierung und Paketprüfung. Für Builds keinen neuen Schlüssel erzeugen.
Den vorhandenen privaten Schlüssel und sein Passwort auf dem Signierrechner
bereitstellen. Bei Verlust oder Kompromittierung ist eine Schlüsselrotation zu planen.

Nur zur erstmaligen Einrichtung auf dem Windows-Signierrechner ausführen:

```powershell
.\scripts\setup-update-signing.ps1
```

Der Aufruf funktioniert auch aus einem WSL-UNC-Checkout ohne zusätzlichen Projektpfad.
Das Skript verwendet die festgelegte Windows-Tauri-CLI in einem lokalen temporären
Verzeichnis und überschreibt keine vorhandenen Schlüssel. `-KeyPath` bezeichnet
eine neue private Datei auf einem lokalen Laufwerk außerhalb des Repositorys.
Standard: `%LOCALAPPDATA%\FBForge\signing\connect-updater.key`. Ein nicht leeres
Passwort vergeben und beides sicher sichern. Nur den öffentlichen Prüfschlüssel
in Git übernehmen. Die zusätzliche `.pub` neben dem privaten Schlüssel ist beabsichtigt.

Für den interaktiven Runner das Passwort nur als Prozessvariable bereitstellen:

```powershell
$secureUpdatePassword = Read-Host 'Passwort des Update-Signaturschlüssels' -AsSecureString
try {
    $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = [Net.NetworkCredential]::new('', $secureUpdatePassword).Password
    .\run.cmd
} finally {
    Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD -ErrorAction SilentlyContinue
    $secureUpdatePassword.Dispose()
}
```

Denselben Windows-Benutzer wie bei der Schlüsselerzeugung verwenden.
`TAURI_SIGNING_PRIVATE_KEY_PATH` erlaubt einen abweichenden lokalen Pfad.
Privaten Schlüssel und Passwort nie in Git, Transkripte oder Artefakte übernehmen.

## Main-Kandidaten signieren und veröffentlichen

1. Den vollständigen Main-SHA festhalten und `Checks` prüfen. Eine erfolgreiche
   `Windows release validation` für genau diesen SHA auswählen, entweder von Main
   oder vom manuell geprüften `release/<Version>`-Branch. Beide Installer müssen
   als nicht abgelaufene Artefakte vorliegen. Bei geänderter SHA oder abgelaufenen
   Artefakten neu validieren. Für den Upgrade-Test einen erfolgreichen Signierlauf
   mit verfügbarem veröffentlichtem Vorgängerpaket angeben.
2. Die vollständige `Real TEST exchange acceptance` für denselben SHA und diese
   `validation_run` erfolgreich abschließen. `local_scanner=true` und alle
   Umfangsbeschränkungen ausgeschaltet lassen. Der Lauf muss ein verfügbares
   `windows-live-acceptance`-Artefakt enthalten.
   `Sign Windows candidate` auf Main mit genau dieser `validation_run` und der
   zugehörigen Live-Lauf-ID als `acceptance_run` starten.
   Interaktiven Runner bereitstellen und `windows-signing` freigeben.
3. Den gesamten Lauf einschließlich `verify-package` abwarten. Geprüft werden App,
   Deinstallationsprogramm, Setup, Zeitstempel, Installation und Upgrade.
4. Einen unveröffentlichten stabilen Release-Entwurf der freizugebenden Version,
   beispielsweise `0.4.0` mit Tag `v0.4.0`, und
   geprüftem Main-SHA vorbereiten. Beschreibung aus `RELEASE_NOTES.md` übernehmen.
5. `Attach verified candidate to draft` mit Signierlauf-ID, Commit, Installer-SHA-256,
   Version und Entwurfs-ID ausführen. Zuordnung und Herkunft werden geprüft.
6. Setup, `SHA256SUMS.txt`, `build-info.json`, `signature-info.json`, `<Installer>.sig`
   und `latest.json` prüfen. Erst danach den passenden Tag und Entwurf veröffentlichen.

Die `windows-verified-signed-*`-Artefakte enthalten unabhängig geprüfte Release-Pakete.
Historische `windows-alpha-signed-*`-Artefakte bleiben kompatibel.
Die Paketversion muss der freizugebenden Version entsprechen. Die Tauri-Signatur entsteht **nach** Authenticode
und bindet mit `--app-version` die Version. `update-release.py` erzeugt das Manifest,
der unabhängige Runner prüft mit `verify-update`. Nach dieser Prüfung weder
Installer verändern noch neu bauen oder separat neu signieren.

Anschließend `https://github.com/FBForge/fbforge-connect/releases/latest/download/latest.json`
und dessen signierten Installer prüfen. Der echte integrierte Update-Test benötigt
eine ältere Installation **mit Updater** und ein neueres passend signiertes Paket:
Hinweis, Download, Abbruch, ungültige Signatur, offene Aktionen, Profilerhalt,
NSIS-Update und Neustart abnehmen. 0.2.0 besitzt keinen Updater. Sein manuelles
Installer-Upgrade prüft Profilerhalt, ersetzt aber diesen Update-Test nicht.

## Scanner-Komponente

Validierung und Signierung führen `stage:scanner` aus. Das Setup bietet die
Komponente abwählbar an. Stille Installation: `/SCANNER=0` oder `/SCANNER=1` vor
`/D=...`. Upgrades erhalten die Auswahl. Unveränderte offizielle Engine-Dateien
werden nicht neu signiert. Hashes, Quellen und Lizenzhinweise gehören zum Paket.

`windows-scanner-component` enthält die genaue Distribution mit Komponenten-ZIP,
datierten Datenbanken, passendem Quellarchiv, Originalsignatur und Lizenzhinweisen.
`attach-candidate.py` prüft und übernimmt sie in den Entwurf. Die vollständige
Distribution öffentlich mitliefern, nicht nur das innere Komponenten-ZIP.
Setup mit/ohne Komponente, Upgrade-Auswahl, Nachinstallation, Signaturimport/-update
und Prozessende prüfen. EICAR nur lokal oder in einer ausdrücklich eigenen
TEST-Konstellation verwenden. Der kontrollierte Live-ICAP-Test versendet kein EICAR.

Die Windows-Validierung vor dem Signieren mit `offline: true` starten. Das
Signiertor verlangt beide erfolgreich geprüften Installer-Artefakte. Die Validierung
kompiliert die App einmal. Anschließend erstellt `tauri bundle` den Offline-Installer
aus derselben EXE und prüft ihren SHA-256 vor und nach dem Verpacken. Beide Setups
werden weiterhin getrennt installiert und auf Profilerhalt geprüft.

Der Signierlauf erzeugt außerdem einen vollständigen Offline-WebView2-Installer.
Er wird getrennt installiert und geprüft. `windows-verified-signed-offline-setup`
enthält den geprüften Offline-Kandidaten. Der Entwurf erhält ihn als
`FBForge-Connect_<Version>_windows-x64-offline.zip`. Die automatische Aktualisierung
verwendet weiterhin das normale Setup. Kein unsigniertes Offline-Artefakt veröffentlichen.

Die nativen Updater-Transporttests verwenden eine ausschließlich lokale Test-CA,
eine fiktive signierte Datei und dieselbe Produktionsprüfung. Sie prüfen echten
HTTPS-Download, Versionsbindung und Abbruch vor den Antwort-Headern. Die Datei ist
nicht ausführbar. Native Regressionen prüfen zusätzlich die tatsächlich verwendeten
Update-Zustände, Versionsbindung, fehlgeschlagene Signaturprüfungen und den
Installationsvorlauf. Abbruch, aktive Arbeit und fehlgeschlagene Profil-Checkpoints
verhindern die Installationsfreigabe. Fehler vor der Übergabe an den Installer
erhalten den geprüften Download. Nach fehlgeschlagenem Installer-Aufruf ist ein
neuer geprüfter Download erforderlich. Das ersetzt nicht die Installation des
endgültigen signierten Pakets.

## Anleitung, Website und Aufräumen

Exporte nach [CONTRIBUTING.md](CONTRIBUTING.md#anleitung-pflegen) erzeugen. Die
[0.3-Anleitung](https://fbforge.de/connect/hilfe/0.3/start) liegt auf Website-Main.
Bei der HTTP-Prüfung am 11. Dezember 2026 lieferten jedoch sowohl `/connect`
als auch die bekannten 0.3-/0.4-Hilfeeinstiege HTTP 404. Die Startseite antwortete
mit HTTP 200. Vor Veröffentlichung die öffentliche Auslieferung der Produktseite,
des Hilfeeinstiegs und aller versionsgebundenen App-Links erneut prüfen.
Die 0.4-Anleitung wird aus diesem Branch exportiert. Vor Freigabe von 0.4.0
unter `/connect/hilfe/0.4` im Website-Repository bereitstellen und alle Kapitel
einschließlich `tests` prüfen. Bis dahin bleibt die öffentliche 0.3-Anleitung
der Einstieg für die veröffentlichte App.
Bei Änderungen Website und Wiki im Browser prüfen. Ältere Anleitungen erhalten.
Bei künftigen Veröffentlichungen vorbereitende Kennzeichnungen im Hilfe-Einstieg
des Website-Repositories entfernen. Die Versions- und Downloadmetadaten werden automatisch aktualisiert.
Bis zur Veröffentlichung zeigen Download und Metadaten auf das tatsächlich
veröffentlichte Paket. Danach übernimmt `Update project information` die neuen
Metadaten und den tatsächlichen Installer-Link. Main-Pushes können bei aktiviertem
`DEPLOY_ENABLED` ein Deployment auslösen, daher Produktionseinstellungen prüfen.
Keine echten Zugangsdaten oder Antragsdaten auf Bildern.

Nach Abnahme überholte Actions-Läufe und nach Übernahme nicht benötigte Branches
entfernen. Erfolgreiche Nachweise, Signierläufe und benötigte Upgrade-Paketquellen
mit Logs und Artefakten erhalten. Aktive schreibende Live-Tests nicht unterbrechen.
Main, veröffentlichte Tags und Releases bleiben erhalten. Veröffentlichung und
Deployment benötigen weiterhin einen ausdrücklich beauftragten Release-Prozess.
