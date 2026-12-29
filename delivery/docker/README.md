# 朵朵美术 V1.0 · 维护 Docker 发布包

构建后，家庭安装可使用 `release/Duoduo-V1.0-linux-amd64.zip` 和 [部署说明](./部署说明.md)。本目录是制作发布包的源文件。发布脚本会自动给 compose.yaml 中的镜像加内容版本号，将镜像和校验记录一同放进 release 目录。

## 重新打包

在 Windows x64 项目根目录使用 Node.js 24、Windows PowerShell 和 Docker Desktop 的本机 Linux 引擎。首次开发环境执行 `npm ci`。应用镜像使用官方 nginx:stable-alpine。发布脚本验证本次选定的镜像仓库摘要，防止构建时标签被悄悄替换。已有对应镜像可跳过下载。

```powershell
docker pull nginx:stable-alpine
docker image inspect nginx:stable-alpine --format '{{json .RepoDigests}}'
npm run package:docker
npm run test:docker
```

如果 stable-alpine 已更新，核实新版基础镜像并更新 [package.mjs](./package.mjs) 中的 digest 后再运行。镜像更新需重新验收。部署已制好的包无需访问镜像仓库。

- 构建会重写项目的 dist 及 release 下同名发布文件，包括发布目录里的默认 settings.ini。请在单独解压的目录长期运行用户实例。重打包前先保留要回滚的旧 ZIP。
- Docker 构建上下文只含 Dockerfile、nginx.conf、原始单页及其预压缩副本。构建使用本地基础镜像和禁网的构建步骤。镜像以 101:101 运行，根目录只读，临时文件留在 tmpfs。容器健康检查请求 /index.html，Windows 启动脚本另行校验实际返回的整页内容。
- 发布包内的 release.json 包含网页与镜像归档校验值。外部 .zip.sha256 校验整个 ZIP。解压后直接运行三个 CMD 中的一个。更新应编辑源文件后重新打包。
- [Docker 走查](../../quality/scenarios/docker.mjs) 从 ZIP 取出镜像并导入本机，使用独立项目名和临时回环端口，运行正式 PowerShell 脚本，检查状态、页面、访问范围、Chrome 课堂与停止操作。结束时只关闭该临时 Compose 项目，镜像保留。
- 项目本身的功能回归命令见 [根目录说明](../../README.md)。跨设备访问、手写笔、华为浏览器中文声音需要家庭网络和实机。
