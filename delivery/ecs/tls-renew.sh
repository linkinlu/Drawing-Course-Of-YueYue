#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "$0")"
if [[ $(basename "$PWD") == duoduo-tls ]]; then cd ..; fi
base=$PWD/duoduo-tls
ip=$(tr -d '\r\n' < classroom-ip.txt)
[[ $ip =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]] || { echo "Invalid classroom-ip.txt"; exit 2; }
exec 9>"$base/renew.lock"
flock -n 9
image=sha256:cce353642f732b71d2a6003fcfd5ce4438b963365c220ebbc1254824e3b4ea70
certbot() {
  timeout 240 docker run --pull never --rm --network host \
    -v "$base/letsencrypt:/etc/letsencrypt:Z" -v "$base/web:/var/www/acme:z" \
    -v "$base/logs:/var/log/letsencrypt:Z" "$image" "$@"
}
case "${1:-renew}" in
  issue)
    certbot certonly --non-interactive --agree-tos --register-unsafely-without-email \
      --preferred-profile shortlived --preferred-challenges http --webroot -w /var/www/acme \
      --ip-address "$ip" --cert-name duoduo-ip --keep-until-expiring
    ;;
  renew) certbot renew --quiet --cert-name duoduo-ip --no-random-sleep-on-renew ;;
  test) certbot renew --dry-run --cert-name duoduo-ip --no-random-sleep-on-renew; exit ;;
  *) exit 2 ;;
esac
dc=(docker compose -p duoduo-drawing-ecs -f compose.yaml)
live=$base/letsencrypt/live/duoduo-ip
site=$base/nginx
openssl x509 -in "$live/fullchain.pem" -noout -dates -issuer -ext subjectAltName
openssl x509 -in "$live/fullchain.pem" -noout -checkend 3600
openssl x509 -in "$live/fullchain.pem" -noout -ext subjectAltName | grep -F "IP Address:$ip"
serial=$(openssl x509 -in "$live/fullchain.pem" -noout -serial | cut -d= -f2)
[[ $serial =~ ^[A-Fa-f0-9]+$ ]]
active=$site/https.inc
prev=$base/previous.inc
if ! grep -Fq "/$serial/" "$active" || [[ ! -f $base/confirmed ]] || [[ $(cat "$base/confirmed") != "$serial" ]]; then
  install -d -m 750 -o 0 -g 101 "$site/$serial"
  install -m 440 -o 0 -g 101 "$live/fullchain.pem" "$site/$serial/fullchain.pem"
  install -m 440 -o 0 -g 101 "$live/privkey.pem" "$site/$serial/privkey.pem"
  cp "$active" "$prev"
  cat > "$site/https.new" <<EOF
listen 8443 ssl default_server;
ssl_certificate /etc/nginx/duoduo/$serial/fullchain.pem;
ssl_certificate_key /etc/nginx/duoduo/$serial/privkey.pem;
ssl_protocols TLSv1.2 TLSv1.3;
ssl_session_cache shared:TLS:2m;
ssl_session_tickets off;
EOF
  chmod 644 "$site/https.new"
  mv -f "$site/https.new" "$active"
  revert() {
    trap - ERR
    install -m 644 "$prev" "$active"
    "${dc[@]}" exec -T classroom nginx -s reload || true
    exit 1
  }
  trap revert ERR
  "${dc[@]}" exec -T classroom nginx -t
  "${dc[@]}" exec -T classroom nginx -s reload
  for _ in {1..12}; do
    sleep 1
    served=$(timeout 5 openssl s_client -connect 127.0.0.1:443 -servername "$ip" </dev/null 2>/dev/null | openssl x509 -noout -serial 2>/dev/null || :)
    if [[ $served == "serial=$serial" ]]; then break; fi
  done
  [[ $served == "serial=$serial" ]]
  actual=$(curl --noproxy '*' -fsS --max-time 20 --connect-to "$ip:443:127.0.0.1:443" "https://$ip/" | sha256sum | awk '{print $1}')
  [[ $actual == "$(cat page.sha256)" ]]
  echo "$serial" > "$base/confirmed"
  trap - ERR
  for old in "$site"/*/; do
    leaf=$(basename "$old")
    if [[ $leaf =~ ^[A-Fa-f0-9]+$ && $leaf != "$serial" ]] && ! grep -Fq "/$leaf/" "$prev"; then
      rm -f -- "$old/privkey.pem" "$old/fullchain.pem"
      rmdir -- "$old" || :
    fi
  done
  echo "HTTPS_CONTENT_OK $actual"
fi
echo RENEWAL_CHECK_OK
