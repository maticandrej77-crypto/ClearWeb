#!/bin/bash
# Testumgebung (Linux, Apache 2.4 + mod_php, siehe README.md „Tests“):
# Live-Version unter https://localhost:8443 (Apache mit .htaccess), Vorschau unter http://127.0.0.1:8099
set -e
cd "$(dirname "$0")/.."
# Live-Test mit eigenem PHP-Skript (CW_FORMULAR=php), danach Standard-Build (Formspree) für dist/ und dist-preview/
CW_FORMULAR=php node build.js >/dev/null
rm -rf /var/www/cw && cp -a dist /var/www/cw
node build.js >/dev/null && chown -R www-data:www-data /var/www/cw
apache2ctl -k stop >/dev/null 2>&1 || true; sleep 1; apache2ctl -k start 2>/dev/null
pkill -f "http.server 8099" >/dev/null 2>&1 || true
(cd dist-preview && nohup python3 -m http.server 8099 --bind 127.0.0.1 >/dev/null 2>&1 &)
touch /tmp/cw-mail.log && chmod 666 /tmp/cw-mail.log
sleep 1; echo "Testserver laufen."
