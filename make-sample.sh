#!/bin/sh
# Builds the sample (invented data, no Firebase) from the same pages. Usage: ./make-sample.sh OUTPUT_FOLDER
set -e
out=${1:?output folder}; mkdir -p "$out"
cp new/core.js new/store.js new/demo.js new/art.js new/sound.js new/pages.js new/entry.js new/logo.png new/admin.js new/app.js new/style.css new/*.woff2 "$out"/
echo 'const CONFIG = {demo: true};' > "$out/config.js"
sed -e 's#<title>[^<]*</title>#<title>দাওয়াহ মিডিয়া নমুনা</title><meta name="claude:search" content="Working sample of a media team management site in Bangla: public home page with an illustrated riverside mosque, team pages, login, daily work entry, production tracking with stages and approvals, monthly report and an admin panel. All names and data are invented. Deep green and white.">#' -e 's#<script src="store.js"></script>#&<script src="demo.js"></script>#' new/index.html > "$out/index.html"
