#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "$0")"
port=80
name=duoduo-drawing-ecs
echo "Checking Linux, Docker Compose and port $port"
[[ $(uname -sm) == "Linux x86_64" ]] || { echo "Requires x86_64 Linux"; exit 2; }
command -v docker >/dev/null || { echo 'Docker is not installed'; exit 3; }
command -v curl >/dev/null || { echo 'curl is not installed'; exit 3; }
command -v ss >/dev/null || { echo 'Need ss to check the port'; exit 3; }
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
sha256sum -c SHA256SUMS
export CLASSROOM_IP=0.0.0.0 CLASSROOM_PORT="$port"
dc=(docker compose -p "$name" -f compose.yaml)
owner=$(docker ps -aq --filter "label=com.docker.compose.project=$name")
if [[ -n $owner ]]; then
    echo "Existing project $name found. Leaving it unchanged."
    exit 4
fi
listeners=$(ss -H -ltn "sport = :$port")
containers=$(docker ps --filter "publish=$port" --format '{{.ID}}')
if [[ -n $listeners || -n $containers ]]; then
    echo "Port $port is occupied. No service stopped."
    ss -Hltnp "sport = :$port" || true
    docker ps --filter "publish=$port" --format "{{.Names}} {{.Ports}}" || true
    exit 5
fi
engine=$(docker info --format '{{.DockerRootDir}}')
free=$(df -Pk "$engine" | awk 'END {print $4}')
(( free >= 350000 )) || { echo "Insufficient disk space"; exit 6; }
tag=$("${dc[@]}" config --images)
[[ $tag == duoduo-classroom:v1.0-* ]]
docker image load -i classroom.tar
[[ $(docker image inspect --format '{{.Id}}' "$tag") == "$(cat image.id)" ]]
rollback() {
    trap - ERR
    echo 'Health check failed, removing only this new Compose project.'
    "${dc[@]}" logs --tail 15 classroom || true
    "${dc[@]}" down --timeout 8 || true
    exit 7
}
trap rollback ERR
"${dc[@]}" up -d --no-build --pull never
cid=$("${dc[@]}" ps -q classroom)
for i in {1..45}; do
    state=$(docker inspect --format '{{.State.Health.Status}}' "$cid")
    if [[ $state == healthy ]]; then break; fi
    sleep 2
done
[[ $state == healthy ]]
observed=$(curl --noproxy '*' --fail --silent --show-error --max-time 15 "http://127.0.0.1:$port/" | sha256sum | cut -d' ' -f1)
[[ $observed == "$(cat page.sha256)" ]]
trap - ERR
"${dc[@]}" ps
echo "DEPLOYED $port $observed"
