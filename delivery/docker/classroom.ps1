[CmdletBinding()]
param(
    [ValidateSet('Start','Status','Stop')][string]$Action='Start',
    [ValidatePattern('^[a-z0-9][a-z0-9_-]{0,48}$')][string]$Project='duoduo-classroom'
)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$compose=@('compose','-p',$Project,'-f','compose.yaml')

function Invoke-ComposeTask([string[]]$Options) {
    & docker @compose @Options
    if ($LASTEXITCODE -ne 0) { throw 'Compose 操作失败。请看上面的 Docker 信息，检查端口占用、Docker 版本和磁盘空间。' }
}

function Get-HomeIP([string]$Selection) {
    if ($Selection -eq '127.0.0.1') { return $Selection }
    $choices=@(
        foreach ($nic in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
            if ($nic.OperationalStatus -ne 'Up' -or $nic.NetworkInterfaceType -notin @('Ethernet','Wireless80211','GigabitEthernet','FastEthernetT')) { continue }
            if (($nic.Name+' '+$nic.Description) -match 'vEthernet|WSL|virtualbox|VMware|Docker|loopback|Mihomo|Tailscale|ZeroTier|VPN|WireGuard|Hyper-V|TAP-Windows') { continue }
            $props=$nic.GetIPProperties()
            if ($Selection -eq 'auto' -and !($props.GatewayAddresses | Where-Object { $_.Address.AddressFamily -eq 'InterNetwork' })) { continue }
            foreach ($item in $props.UnicastAddresses) {
                $ip=$item.Address.ToString()
                if ($ip -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)') { $ip }
            }
        }
    )
    if ($Selection -ne 'auto') {
        if ($choices -notcontains $Selection) { throw 'settings.ini 指定的地址不是当前电脑可用的家庭网卡私有 IPv4。请改回 auto 或填 127.0.0.1。' }
        return $Selection
    }
    if ($choices.Count -eq 1) { return $choices[0] }
    if ($choices.Count -gt 1) { Write-Host ('有多个候选地址，请在 settings.ini 中指定一个。候选为 '+($choices -join '、')) }
    else { Write-Host '没有检测到家庭内网 IPv4。请连接家庭 Wi-Fi 后再次部署。' }
    Write-Host '此次仅在这台电脑上开放。' -ForegroundColor Yellow
    return '127.0.0.1'
}

function Get-ArchiveHash {
    $sha=[Security.Cryptography.SHA256]::Create()
    $stream=[IO.File]::OpenRead((Join-Path $PSScriptRoot 'classroom.tar'))
    try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') }
    finally { $stream.Dispose(); $sha.Dispose() }
}

function Test-ClassroomPage([string]$Url, [string]$Expected) {
    $client=New-Object Net.WebClient
    $client.Proxy=$null
    $sha=[Security.Cryptography.SHA256]::Create()
    try {
        $data=$client.DownloadData($Url)
        $actual=[BitConverter]::ToString($sha.ComputeHash($data)).Replace('-','')
        if ($actual -ne $Expected) { throw '网页与发布包的校验值不同。请确认访问的是本次部署的课堂。' }
    } finally { $client.Dispose(); $sha.Dispose() }
}

try {
    Write-Host '朵朵美术 V1.0 | Docker Compose' -ForegroundColor Cyan
    if (!(Get-Command docker.exe -ErrorAction SilentlyContinue)) { throw '没有找到 Docker Desktop。请安装并启动，之后重新双击脚本。' }
    $engine=& docker version --format '{{.Server.Os}}/{{.Server.Arch}}'
    if ($LASTEXITCODE -ne 0) { throw '请启动 Docker Desktop，等引擎就绪后再运行。' }
    if ($engine -ne 'linux/amd64') { throw '本包适用于 Linux AMD64 容器。请使用 x64 电脑并切换到 Linux 容器。' }
    & docker compose version
    if ($LASTEXITCODE -ne 0) { throw '当前 Docker 没有 Compose 插件。请使用带 Compose 的 Docker Desktop。' }
    $env:CLASSROOM_IP='127.0.0.1'
    $env:CLASSROOM_PORT='4173'
    if ($Action -eq 'Stop') {
        Invoke-ComposeTask @('stop','classroom')
        Write-Host '课堂已停止。再次双击一键部署即可启动。'
        exit 0
    }
    if ($Action -eq 'Status') {
        Invoke-ComposeTask @('ps','--all')
        $binding=& docker @compose port classroom 8080
        if ($LASTEXITCODE -ne 0 -or !$binding) { throw '课堂没有运行。请先双击一键部署。' }
    } else {
        $settings=Get-Content -LiteralPath 'settings.ini' -Raw -Encoding UTF8 | ConvertFrom-StringData
        $port=$settings.CLASSROOM_PORT
        if ($port -notmatch '^[1-9][0-9]{3,4}$' -or [int]$port -gt 65535 -or [int]$port -lt 1024) { throw 'CLASSROOM_PORT 应为 1024 到 65535 之间的数字。' }
        $env:CLASSROOM_PORT=$port
        $env:CLASSROOM_IP=Get-HomeIP $settings.CLASSROOM_IP
        $binding=$env:CLASSROOM_IP+':'+$port
    }
    $release=Get-Content -Raw -LiteralPath 'release.json' -Encoding UTF8 | ConvertFrom-Json
    if ($Action -eq 'Start') {
        Write-Host '正在检查离线镜像和部署配置…'
        if ((Get-ArchiveHash) -ne $release.archiveSHA256) { throw '镜像包不完整，请重新解压原始 ZIP。' }
        $configured=Invoke-ComposeTask @('config','--images')
        if ($configured -ne $release.tag) { throw '镜像标签与发布记录不匹配，请完整解压同一版安装包。' }
        $images=& docker image ls --no-trunc --quiet $release.tag
        if ($LASTEXITCODE -ne 0) { throw '无法读取本机镜像列表。' }
        if ($images -notcontains $release.imageId) {
            & docker image load --input classroom.tar
            if ($LASTEXITCODE -ne 0) { throw '载入镜像失败，请检查 Docker 磁盘空间。' }
        }
        $imageId=& docker image inspect --format '{{.Id}}' $release.tag
        if ($LASTEXITCODE -ne 0 -or $imageId -ne $release.imageId) { throw '本地镜像与本次发布不一致。' }
        Write-Host "正在启动 $binding …"
        Invoke-ComposeTask @('up','-d','--no-build','--pull','never','--wait','--wait-timeout','60')
    }
    $url='http://'+$binding+'/'
    Test-ClassroomPage $url $release.pageSHA256
    Write-Host '网页校验通过。关闭此窗口不会停止课堂。' -ForegroundColor Green
    if ($binding -like '127.0.0.1:*') { Write-Host "仅电脑可用  $url" -ForegroundColor Yellow }
    else { Write-Host "电脑与同网平板打开  $url" -ForegroundColor Cyan }
    Write-Host '作品留在当前浏览器，换网址、换设备或清理浏览器前请导出备份。'
} catch {
    Write-Host ("操作未完成。"+$_.Exception.Message) -ForegroundColor Red
    exit 1
}
