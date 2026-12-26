#!/bin/sh
# Builds the sample (invented data, no Firebase) from the same pages. Usage: ./make-sample.sh OUTPUT_FOLDER
set -e
out=${1:?output folder}; mkdir -p "$out"
for f in new/*.js new/*.css new/*.png new/*.woff2; do case $f in */config.js|*/firebase.js) ;; *) cp "$f" "$out"/;; esac; done
echo 'const CONFIG = {demo: true};' > "$out/config.js"
sed -e 's#<title>[^<]*</title>#<title>Dawah Media sample</title><meta name="claude:search" content="Working sample of a media team management site in English and Bangla: public home page with an animated camera set, production sheet, board and calendar, monthly report, team and member pages, login and an admin dashboard. All names and data are invented. Deep green, lime and orange.">#' -e '/og:/d;/rel="manifest"/d;/<!-- What WhatsApp/d' -e 's#<script src="store.js"></script>#&<script src="demo.js"></script>#' new/index.html > "$out/index.html"
