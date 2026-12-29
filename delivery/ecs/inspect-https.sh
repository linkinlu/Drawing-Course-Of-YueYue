#!/usr/bin/env bash
set -u
export LC_ALL=C
echo '=== classroom / host ==='
date -u
hostname -f
cat /etc/os-release | grep '^PRETTY_NAME='
ss -lntp '( sport = :443 or sport = :80 )'
docker ps --format '{{.Names}} {{.Image}} {{.Ports}}' | grep -Ei 'nginx|traefik|openresty|caddy|duoduo|:443->|:80->'
for bin in nginx openssl certbot caddy acme.sh; do command -v "$bin" || :; done
openssl version
systemctl list-timers --all --no-pager | grep -Ei 'certbot|acme|letsencrypt|renew' || :
echo '=== TLS vhosts, certificate paths and renewal tools ==='
for dir in /etc/nginx /usr/local/nginx/conf /www/server/panel/vhost/nginx /etc/httpd /etc/apache2 /opt/1panel/apps/openresty /etc/caddy; do
 if [[ -d "$dir" ]]; then
    grep -rIEh --include='*.conf' --include='Caddyfile' '^[[:space:]]*(server_name|ssl_certificate|ServerName|ServerAlias|SSLCertificateFile)[[:space:]]+' "$dir" | sort -u | head -100
 fi
done
for id in $(docker ps --format '{{.ID}} {{.Image}} {{.Ports}}' | awk '/nginx|openresty|caddy|traefik|:443->/{print $1}'); do
 docker inspect -f '{{.Name}} {{range .Mounts}}{{.Source}}:{{.Destination}} {{end}}' "$id"
 docker exec "$id" nginx -T 2>/dev/null | grep -E '^[[:space:]]*(server_name|ssl_certificate)[[:space:]]+' | head -50 || :
done
echo '=== public certificate metadata ==='
for dir in /etc/letsencrypt/live /etc/ssl /etc/pki/tls/certs /etc/nginx /root/.acme.sh /www/server/panel/vhost/cert /www/server/panel/vhost/ssl /usr/local/nginx/conf /etc/caddy /etc/acme /usr/local/etc /opt /srv /data /home /root /www /usr/local/openresty /var/lib/caddy /var/lib/docker/volumes; do
 [[ -d "$dir" ]] || continue
 find "$dir" -maxdepth 7 \( -name 'node_modules' -o -name '.cache' -o -name 'ca-certificates' -o -name 'private' -o -name 'acme-v02.api.letsencrypt.org' -o -name '.npm' -o -name '.git' \) -prune -o \( -type f -o -type l \) \( -iname '*.pem' -o -iname '*.crt' -o -iname '*.cer' -o -iname '*.pfx' -o -iname '*.p12' -o -name 'acme.json' \) ! -iname '*key*' ! -iname '*bundle*' ! -iname '*ca-certificates*' -print 2>/dev/null
done | sort -u | head -350 | while IFS= read -r cert; do
 case "$cert" in *.pfx|*.p12|*/acme.json) echo "STORE $cert";continue;; esac
 [[ -f "$cert" ]] || continue
 details=$(openssl x509 -in "$cert" -noout -subject -issuer -dates -ext subjectAltName 2>/dev/null) || continue
 if grep -Eq 'DNS:|IP Address:' <<< "$details"; then
   printf 'CERT %s\n%s\n' "$cert" "$details"
 fi
done
echo '=== management ==='
ls -d /root/.acme.sh /etc/letsencrypt /www/server/panel /opt/1panel 2>/dev/null || :
if [[ -f /root/.acme.sh/acme.sh ]]; then /root/.acme.sh/acme.sh --list 2>/dev/null | head -20; fi
echo INSPECTION_COMPLETE
