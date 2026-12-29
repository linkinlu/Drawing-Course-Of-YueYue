#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "$0")"
dc=(docker compose -p duoduo-drawing-ecs -f compose.yaml)
base="$PWD/duoduo-tls"
timer=duoduo-ip-renew
preflight() {
  test "$(id -u)" = 0
  [[ -s classroom-ip.txt ]] || { echo "Missing classroom-ip.txt in the deployment directory"; return 1; }
  for bin in curl openssl ss flock timeout docker systemctl; do command -v "$bin"; done
  [[ -d /run/systemd/system && ! -e /etc/systemd/system/$timer.timer && ! -e /etc/systemd/system/$timer.service ]]
  [[ -z "$(ss -H -ltn 'sport = :443')" ]]
  [[ -z "$(docker ps --filter publish=443 -q)" ]]
  [[ ! -e compose.before-https.yaml ]]
  cid=$("${dc[@]}" ps -q classroom)
  [[ -n $cid ]]
  [[ $(docker inspect --format '{{.Config.User}}' "$cid") == '101:101' ]]
  expected=$(cat page.sha256)
  [[ $expected == "$(curl --noproxy '*' -fsS --max-time 15 http://127.0.0.1/ | sha256sum | awk '{print $1}')" ]]
  [[ $(df -Pk "$(docker info --format '{{.DockerRootDir}}')" | awk 'END {print $4}') -gt 500000 ]]
  if [[ -d /opt/1panel ]]; then
    find /opt/1panel -maxdepth 12 -type f \( -name fullchain.pem -o -name '*.crt' \) -exec openssl x509 -in {} -noout -subject -dates -ext subjectAltName \; 2>/dev/null | head -40 || :
  fi
  echo PRECHECK_OK
}
trap 'echo "FAILED line $LINENO"' ERR
preflight
sha256sum -c tls-upload.sha256
docker load -i duoduo-certbot.tar.gz
docker run --rm --pull never --network none sha256:cce353642f732b71d2a6003fcfd5ce4438b963365c220ebbc1254824e3b4ea70 --version
install -d -m 700 "$base" "$base/letsencrypt" "$base/logs"
install -d -m 755 "$base/nginx" "$base/web" "$base/web/.well-known" "$base/web/.well-known/acme-challenge"
install -m 700 tls-renew.sh "$base/renew.sh"
docker exec "$cid" cat /etc/nginx/nginx.conf > "$base/nginx.before"
grep -q 'listen 8080 default_server;' "$base/nginx.before"
sed '/listen 8080 default_server;/a\        include /etc/nginx/duoduo/https.inc;\n        location ^~ /.well-known/acme-challenge/ { root /var/www/acme; default_type text/plain; try_files $uri =404; }' "$base/nginx.before" > "$base/http.conf"
: > "$base/nginx/https.inc"
if [[ -f "$base/confirmed" ]]; then mv "$base/confirmed" "$base/previous-confirmation"; fi
chmod 644 "$base/http.conf" "$base/nginx/https.inc"
grep -q '^    read_only: true' compose.yaml
sed '/^    read_only: true/i\      - "0.0.0.0:443:8443"\n    volumes:\n      - ./duoduo-tls/http.conf:/etc/nginx/nginx.conf:ro,z\n      - ./duoduo-tls/nginx:/etc/nginx/duoduo:ro,z\n      - ./duoduo-tls/web:/var/www/acme:ro,z' compose.yaml > compose.https.yaml
docker compose -p duoduo-drawing-ecs -f compose.https.yaml config --quiet
docker compose -p duoduo-drawing-ecs -f compose.https.yaml run --rm --no-deps -T classroom -t
cp -p compose.yaml compose.before-https.yaml
rollback() {
  line=$1
  trap - ERR
  echo "HTTPS setup failed at line $line. Restoring original HTTP."
  systemctl disable --now "$timer.timer" 2>/dev/null || true
  if [[ -f /etc/systemd/system/$timer.timer ]]; then
    rm -f "/etc/systemd/system/$timer.timer" "/etc/systemd/system/$timer.service"
    systemctl daemon-reload
  fi
  cp -p compose.before-https.yaml compose.yaml
  "${dc[@]}" up -d --pull never --no-build
  mv compose.before-https.yaml "$base/rollback-$(date +%s).yaml"
  exit 1
}
trap 'rollback "$LINENO"' ERR
mv compose.https.yaml compose.yaml
"${dc[@]}" up -d --pull never --no-build
testfile="$base/web/.well-known/acme-challenge/duoduo-test"
echo DUODUO > "$testfile"
chmod 644 "$testfile"
curl --noproxy '*' -fsS --retry 6 --retry-connrefused --max-time 15 http://127.0.0.1/.well-known/acme-challenge/duoduo-test | grep -Fx DUODUO
rm -f "$testfile"
echo HTTP01_READY
"$base/renew.sh" issue
cat > /etc/systemd/system/$timer.service <<EOF
[Unit]
Description=Renew drawing classroom IP certificate and reload Nginx
Wants=network-online.target
After=network-online.target docker.service
Requires=docker.service
[Service]
Type=oneshot
ExecStart=$base/renew.sh renew
TimeoutStartSec=360
EOF
cat > /etc/systemd/system/$timer.timer <<EOF
[Unit]
Description=Check classroom TLS certificate every 8 hours
[Timer]
OnCalendar=*-*-* 00,08,16:10:00
RandomizedDelaySec=1200
Persistent=true
[Install]
WantedBy=timers.target
EOF
chmod 644 /etc/systemd/system/$timer.service /etc/systemd/system/$timer.timer
systemctl daemon-reload
systemctl enable --now "$timer.timer"
systemctl is-active "$timer.timer"
systemctl list-timers "$timer.timer" --no-pager
trap - ERR
echo HTTPS_INSTALLED
if systemctl start "$timer.service"; then echo TIMER_SERVICE_OK; else echo TIMER_SERVICE_FAILED; fi
if "$base/renew.sh" test; then echo DRY_RUN_OK; else echo DRY_RUN_FAILED; fi
echo HTTPS_FINISHED
