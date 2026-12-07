set -e
mkdir -p hi final
# name scene renderW renderH outW outH
while read name scene rw rh ow oh; do
  node shoot.js $scene $rw $rh hi/$name.png 2>&1 | grep -v ReadPixels
  convert hi/$name.png -colorspace sRGB -filter Lanczos -resize ${ow}x${oh}! -strip -interlace Plane -sampling-factor 4:2:0 -quality 86 final/$name.jpg
done <<'LIST'
amifara-merkmale-2in1 merkmale 2400 2400 1800 1800
amifara-weihnachtsmarkt markt 2133 1600 1600 1200
amifara-kaminabend abend 2133 1600 1600 1200
amifara-wichteln-geschenke wichteln 2133 1600 1600 1200
amifara-weihnachten-im-glas winter 2700 1800 2100 1400
amifara-sechs-farben farben 1866 1866 1400 1400
amifara-abschluss-banner abschluss 3200 1372 2800 1200
amifara-social-share social 2400 1260 1200 630
LIST
ls -la final
