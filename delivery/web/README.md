# V1.1 静态网页发布与离线使用

使用 Node.js 24，在项目根目录运行。无需账号服务、后端 API 或服务器数据库。

```sh
npm ci
npm run build
npm run test:web
npm run preview:web
```

用终端给出的 localhost 地址预览。离线功能依赖 Service Worker 和 Cache Storage，正式网址需要 HTTPS。普通局域网 HTTP 地址仍可在线打开。开发服务器不生成分章包，测试分章与断网行为请使用构建后的产物。

## 选择发布方式

- **静态托管**　发布整个 `dist-web/`，包含 `index.html`、`sw.js`、`assets/`。不要通过双击打开拆分版 HTML。子目录部署时使用以斜杠结束的网址。例如 `https://example.org/art/`。根路径部署时，建议使用独立站点，避免与已有 Service Worker 的控制范围重叠。
- **Docker Compose**　在仓库根目录执行 `docker compose -f delivery/web/compose.yaml up -d --build`。默认仅监听 `127.0.0.1:4180`，可将已有的 HTTPS 入口反向代理到这里。查看状态用 `docker compose -f delivery/web/compose.yaml ps`，停止用 `docker compose -f delivery/web/compose.yaml down`。新项目与旧版容器端口分开。镜像只包含 Nginx 配置与已生成的网页。
- **单文件离线版**　直接复制 `dist/index.html`。这份文件内嵌全部配音、插画和课程，适合没有 HTTPS 或第一次使用就没有网络的环境。原来的 `npm run lan`、`npm run package:docker` 继续分发这个版本。

## 更新和缓存

1. 先发布带内容指纹的 `assets/`，再发布入口 HTML 和 `sw.js`。用静态托管时，建议短期保留上一版的指纹资源，方便还没关掉旧页面的用户继续学习。更新期间避免把不存在的文件重写到首页。
2. HTML 和 Service Worker 用 `Cache-Control: no-cache`，指纹资源可长期缓存。JS 要返回 JavaScript 类型，MP3 要返回 `audio/mpeg`。内附 Nginx 配置启用预压缩的 HTML、JS、CSS 和 JSON。使用其他托管平台时也要开启文本压缩。
3. 首次打开缓存入口、界面代码、样式、封面、欢迎语和离线清单。进入某一课才加载所在章 3 节课的教案，播放时请求对应配音。目录保留标题、备份验证和绘本播放所需的索引，通用绘制代码与字幕也在应用中。打开过一课不代表整章已存好。
4. 在「家长工具 → 离线课程」选择章节或全量保存。首次保存一章也会下载通用提示音和角色插画。浏览器最多并行保存 4 份资源。暂停后可继续。播放器请求部分音频时，Service Worker 从完整音频返回所需字节。
5. 更新会等待旧页面关闭后再接管。再次打开后可复用仍匹配的资源，出门前请重新检查离线章节。浏览器清理或存储额度不足都可能导致缓存丢失。作品仍用原有 IndexedDB，切换域名、端口、HTTP/HTTPS 或浏览器前请导出家庭备份。

## 验收

`npm run test:web` 使用临时本机静态服务和独立浏览器，核对 20 章与课程源数据、首屏请求、未下载时断网重试、离线续课、音频分段读取和最后一课。首次传输统计包含离线安装请求的响应体，不含协议头。运行 `npm test` 检查课程和存档规则，`npm run test:voices` 检查单文件配音。

如需测试本机构建的同一版 Nginx 服务，设置环境变量 `WEB_TEST_URL=http://127.0.0.1:4180/` 后运行 `npm run test:web`。这个测试会下载全部课程，应使用本地环境。端口测试结束后清除环境变量。
