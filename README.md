# Tasks.md for Dopame OS

> 状态：迁移完成，待主办方验收（2026-12-04）。用 acdev 1.2.3 打包通过（`acdev check`、`acdev build`），端到端测试在真实运行时里连续跑两遍全部通过（见下面「端到端测试」）。还没在 Dopame OS 虚拟机里验收：主办方说当前虚拟机镜像和 1.2.3 不兼容，正在处理。

Tasks.md 是一个用文件存数据的看板：每一列是一个文件夹，每张卡片是一个 Markdown 文件。这个仓库把它迁到 Dopame OS 上，作为一个带后端的 Dopame 应用运行。

## 原项目

- 地址：https://github.com/BaldissaraMatheus/Tasks.md
- 版本：标签 `3.3.0`（提交 `8f43374`），以 git 子模块放在 `upstream/`
- 编辑器子模块：https://github.com/BaldissaraMatheus/Stacks-Editor（提交 `a25d53d`）
- 许可证：MIT（见 `LICENSE`，原样保留）

## 仓库结构

```
upstream/               原项目，git 子模块，固定在 3.3.0
patches/                对原项目的改动，一个补丁一件事
scripts/build.mjs       从 upstream/ + patches/ 生成下面这些文件
index.html, public/     生成的前端（原项目前端的 Vite 构建结果）
icon.png                应用图标（原项目的图标）
src/vendor/tasks-backend.mjs  生成的后端（原项目后端连同 npm 依赖打成一个 ES 模块）
src/server.js           后端入口，加载上面的后端
acde.config.jsonc       应用配置：入口、后端、数据目录
```

生成的文件已经提交，`acdev build` 不需要联网，也不需要再装 npm 包。要从原项目重新生成：

```sh
git submodule update --init --recursive
bun scripts/build.mjs
acdev check
acdev build
```

## 改了什么

| 补丁 | 改了什么 | 为什么 |
| --- | --- | --- |
| `0001` | 去掉 PWA 插件（vite-plugin-pwa） | Dopame 的页面运行时没有 Service Worker |
| `0002` | 路由改成 URL 的 hash（`#/列/卡片.md`）；接口地址固定为同源的 `/_api` | 应用窗口固定打开 `index.html`，没有地址栏；页面和后端同源 `http://acde.local`，不写主机名和端口 |
| `0003` | 删除卡片、批量删除时的确认，从 `window.confirm()` 改成页面里的对话框 | Dopame 上 `confirm()` 恒为 `false`，原样会永远删不掉 |
| `0004` | 后端启动时先建好任务目录和图片目录；目录不存在时不再抛出未处理的异常 | 原项目靠 Docker 的启动脚本建目录；在 Dopame 上第一次启动时数据目录是空的 |
| `0005` | 所有按钮、输入框、下拉框都有可读的名字（图标按钮写明是哪一列、哪张卡片的，如 "Create card: Todo"）；列的卡片数写成文字 | 总管 AI 按角色和名字操作页面 |
| `0006` | 新功能（见下面的「新功能」） | |
| `0007` | 界面重新设计，默认配色改成浅色/深色两套（跟随系统） | 原默认主题是灰色的 GNOME 风格 |
| `0008` | 新功能：中文界面 | 原项目只有英文和西班牙文 |
| `0009`-`0011` | 新看板第一次打开时，自动建好 3 列和几张示例卡片；语言按第一次打开的窗口定（中文或英文） | 原项目第一次打开是一片空白 |

构建时还有一处小改动（在 `scripts/build.mjs` 里，不改原项目代码）：`@koa/multer` 通过 `fix-esm` 在运行时加载 `multer`，打包工具跟不过去，构建时改成直接 `require('multer')`，效果相同。

## 服务

- 随包带的：没有。后端是原项目的 Koa 服务，在 Dopame OS 上由 Bun 运行。
- 现场安装的：没有。
- 通信方式：后端监听 `PORT`（Dopame 运行时把它改成本应用私有的 AF_UNIX 套接字），页面用同源的 `fetch('/_api/...')` 访问。
- 数据位置：都在应用数据目录 `${ACDE_APP_DATA}` 下：
  - `tasks/<列名>/<卡片名>.md`：列和卡片
  - `config/sort.json`：手动排序（拖动后的位置）
  - `config/tags.json`：标签颜色
  - `config/images/`：卡片里上传的图片
- 后端的 `lifetime` 是 `app`：同一个应用的多个窗口共用一个后端，看到的是同一块看板。

## 核心功能怎么验

1. 新建、重命名、删除看板列：点顶部 **New lane** 新建一列；点列名右边的 **⋮**（Show options），选 **Rename** 改名、选 **Delete lane** 删除 → 列表随之变化，数据目录 `tasks/` 下的文件夹同样新建、改名、删除。
2. 新建卡片并拖到别的列，重开应用后位置不丢：点列名右边的 **+** 新建卡片，把卡片拖到另一列 → 关掉应用再打开，卡片还在新的列里、顺序不变（`.md` 文件被移到新列的文件夹，顺序记在 `config/sort.json`）。
3. 卡片内容保存为应用数据目录下对应列文件夹里的 `.md` 文件：点开卡片，在编辑器里写内容 → `tasks/<列名>/<卡片名>.md` 的内容和编辑器里一致。
4. 给卡片加标签并按标签筛选：点开卡片，在 **Add tag** 输入标签名并回车 → 卡片上出现标签；顶部 **Filter by tag** 选这个标签 → 只显示带这个标签的卡片。

## 新功能

1. **到期提醒**：表头下方一条提醒栏，列出已经过期和今天到期的卡片（按卡片里的 `[due:YYYY-MM-DD]`），点名字直接打开卡片。没有到期的卡片时不显示。
   - 验证：给一张卡片设今天的 **Due date** → 提醒栏出现 "Due today (1): 卡片名 (列名)"；点它 → 打开这张卡片。
2. **导出看板**：表头的 **Export board** 把整个看板（每列、每张卡片的内容）生成一份 Markdown，可以 **Copy** 复制或 **Download .md** 下载。
   - 验证：点 **Export board** → 对话框里是 "# Tasks.md"、每列一个 "##"、每张卡片一个 "###" 和它的内容。
3. **复制卡片**：卡片的 **⋮** 菜单里多了 **Duplicate**，复制出一张同列、同内容、同标签和到期日的卡片，名字加 " (copy)"。
   - 验证：在卡片上选 **Duplicate** → 下面出现 "名字 (copy)"，数据目录里多一个 `名字 (copy).md`，内容相同。
4. **列的卡片上限**：列的 **⋮** 菜单里多了 **Set card limit**，给这一列设最多几张卡片；计数显示成 "3 / 2"，超过时变红，并写成文字 "over the limit of 2"。上限保存在本机，重开应用还在；列改名时跟着走。
   - 验证：给一列设上限 2，再加第 3 张卡片 → 计数变成红色的 "3 / 2"。

5. **中文界面**：顶部 **语言** 里选 **中文**，所有按钮、菜单、提示都变成中文；系统是中文时默认就是中文。
   - 验证：语言选中文 → 顶部变成「搜索卡片、排序、新建列、导出看板」。
   - 说明：列名和卡片名是你自己的文件夹名和文件名，换语言时不会跟着变。第一次打开时建的示例看板，按当时的语言写一次。

## 总管

- 总管能操作：表头的搜索框、排序、按标签筛选、视图、语言都有名字；每列的 **Create card: 列名**、**Show options: 列名**，每张卡片的 **Show options: 卡片名**，改名和加标签的输入框（Lane、Card、Add tag）都有名字；菜单里的 Rename、Delete lane、Set card limit、Duplicate 都是按钮；删除确认是页面里的对话框（Confirm / Cancel）。
- 总管能调用：（开发中，等 acdev 发布 actions 支持）

## 和原项目的不同

- 没有 PWA（离线安装、自动更新）。
- 网址形如 `index.html#/卡片.md`，原项目是 `/卡片.md`。
- 原项目可以通过环境变量 `BASE_PATH` 部署在子路径下；Dopame 版固定在应用自己的来源下，不用这个设置。
- 自定义主题：原项目从配置目录读 `stylesheets/custom.css`；Dopame 版用随包的默认主题（Adwaita）。

## 已知问题

- acdev 2.0.7 在 Windows 上打包带后端的应用会报路径错误（主办方已确认），所以要在 macOS 或 Linux 上运行 `acdev build`。

## AI 工具

- Kiro（Claude）：读代码、写补丁、写构建脚本和本说明，人工检查和测试。

## 总管能调用（actions）

`acde.config.jsonc` 里声明了 5 个 action，页面用 `acde:actions` 回答（补丁 `0014`）。它们走页面同一个 `/_api`，总管建的卡片和手工建的一样，都是 Markdown 文件。

| action | 做什么 | 只读 |
|---|---|---|
| `list_board` | 列出所有列和卡片（标签、到期日） | 是 |
| `create_lane` | 新建一列 | |
| `create_card` | 在某列新建卡片，可带标签、到期日、正文 | |
| `move_card` | 把卡片移到另一列 | |
| `export_board` | 整个看板导出成一份 Markdown | 是 |

验证：

```sh
acdev action tasks-md list_board
acdev action tasks-md create_card '{"lane":"To do","name":"Call the school","tags":["agent"],"due":"2026-12-31"}'
acdev action tasks-md move_card '{"name":"Call the school","to":"Done"}'
```

列或卡片不存在时，回答是带原因的错误（如 `not_found`: `no lane "Nope"`），不会建错地方。

## 工具版本

按主办方 2026-12-03 的群公告，用 acdev **1.2.3** 稳定版打包和测试。SDK 在项目里（`.acde-sdk/`，`file:./.acde-sdk`），打包不需要联网。

```sh
acdev check
acdev build
acdev test      # 在真实的 acde 运行时里跑端到端测试
```

## 端到端测试

`e2e/` 里的测试在真实运行时里跑，每个测试都从空的数据目录开始，所以也覆盖第一次启动。本机 Windows 上用 acdev 1.2.3 连续跑两遍，全部通过：

| 测试 | 查什么 |
|---|---|
| 新看板 | 3 列、示例卡片、今天到期提醒，语言跟界面一致 |
| 新建卡片 | 保存后刷新还在 |
| 拖动卡片 | 换列后刷新还在 |
| 按标签筛选 | 只剩这个标签的卡片 |
| 中英切换 | 按钮文字跟着变 |
| 导出看板 | 得到整板 Markdown |
| 总管调用 | list_board、create_lane、create_card、move_card、export_board |
| 总管出错 | 不存在的列返回清楚的错误 |

