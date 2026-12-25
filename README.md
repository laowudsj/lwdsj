# WebMC · 在浏览器里玩 Minecraft 1.20.1

把原版 Minecraft Java 1.20.1 搬进浏览器，配上像素风主页、独立游戏页和 C418《Minecraft》背景音乐。**每个人都可以在自己的 Windows 电脑本地运行，无需安装 Java / Node.js，无需联机服务器。**

## 下载与运行

👉 **[下载 WebMC 本地版 v1.0.0（Windows x64）](https://github.com/laowudsj/lwdsj/releases/download/v1.0.0-local/WebMC-Local-Windows-x64.zip)** · 约 231 MB

1. 下载 ZIP 并**完整解压**到任意文件夹。
2. 双击 **启动WebMC.cmd**。脚本会启动本地 1.20.1 服务端、ViaProxy 协议兼容层和网页网关，并自动用兼容的 Edge 打开 `http://127.0.0.1:8787/`。
3. 首页下滑到「加入我们」→「网页游玩」→ 点 **打开网页版**（在新标签页打开游戏页）→ 点 **开始游戏**。
4. 第一次进入依次点 **Done → Done → Continue Anyway**，方块世界加载出来就能玩。
5. 不玩时双击 **停止WebMC.cmd** 关闭三个本地服务；下次再双击启动即可。

也欢迎直接看 [Releases 页面](https://github.com/laowudsj/lwdsj/releases/tag/v1.0.0-local)。

## 包含内容

- 原「我们的服务器」像素风主页 + 新标签页独立游戏页 + 原版 Minecraft 1.20.1（种子 1201，和平难度）。
- 官方 EaglercraftX 1.8.8 WASM-GC 客户端、ViaProxy 3.5.1 协议兼容层、自写 WebMC WebSocket↔TCP 中继网关。
- 可直接运行的 Eclipse Temurin JRE 17、官方 Node.js 24 与 `ws` 依赖；无需另装运行时。
- C418《Minecraft》背景音乐与首页右下角声音开关；压缩包内的 `README.md` 带完整图文步骤。

## 说明

- 仅 Windows 10/11 x64，需电脑上已有 Microsoft Edge 或 Google Chrome。
- 这是**本地版**：每台电脑各自运行自己的世界，服务只监听 `127.0.0.1`（25565 / 25568 / 8787）；不是公网联机版，无需放行防火墙。
- `laowudsj.github.io/lwdsj` 只是静态展示页，不含网页版后端；实际游玩请使用上面的本地发行包。
- 发行包 SHA-256：`2ADA3E1F55512288E526598E861D360B7EC7D7B33A1039DF743DBB2C7A542636`
