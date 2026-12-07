# Amifara – Render-Pipeline für die Stimmungsbilder

Alle Sektions- und Stimmungsbilder des Shops (Ordner `../bilder/`) entstehen hier aus einem
selbst gebauten 3D-Modell des 2-in-1 Thermo-Weinglases (three.js), gerendert in Chromium.
Die Produktfotos in der Shopify-Galerie stammen nicht von hier.

## Starten

```bash
npm install                      # three.js + Schriften
npm install playwright           # falls noch nicht vorhanden; braucht Chromium
python3 -m http.server 8765 &    # index.html muss über HTTP laufen
node shoot.js abschluss 1600 686 test.png   # eine Szene
bash final.sh                    # alle Bilder -> final/*.jpg (braucht ImageMagick)
```

## Aufbau

- `lib/glass.js` – Modell des Glases (Kelch, Stiel, Deckel, Magnetscheibe) und die sechs Farben.
- `lib/stage.js` – Licht, Studio-Umgebung, Schatten, Tiefenschärfe, Untergründe (Travertin, Holz, Leinen).
- `lib/fx.js` – 2D-Ebenen: Bokeh, Schnee, Dampf, Körnung, Vignette.
- `scenes/*.js` – eine Datei pro Bild.

| Datei | Szene | Platz im Shop |
|---|---|---|
| amifara-merkmale-2in1.jpg | merkmale | Merkmale (Startseite + Produktseite) |
| amifara-weihnachtsmarkt.jpg | markt | Geschenkideen, Karte 1 |
| amifara-kaminabend.jpg | abend | Geschenkideen, Karte 2 |
| amifara-wichteln-geschenke.jpg | wichteln | Geschenkideen, Karte 3 |
| amifara-weihnachten-im-glas.jpg | winter | Bordeaux-Band „Weihnachten im Glas“ |
| amifara-sechs-farben.jpg | farben | Gut zu wissen (Startseite + Produktseite) |
| amifara-abschluss-banner.jpg | abschluss | Abschluss, Bild unten |
| amifara-social-share.jpg | social | Theme-Einstellung „Amifara Teilen“ |
