# 星愿圣诞树

![Three.js](https://img.shields.io/badge/Three.js-r180-049EF4?style=flat&logo=threedotjs&logoColor=white)
![WebGL 2](https://img.shields.io/badge/WebGL-2.0-990000?style=flat&logo=webgl&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio-Synthesized-D4A017?style=flat)
![Offline Ready](https://img.shields.io/badge/Offline-Single_HTML-2EA043?style=flat)
![Mobile Friendly](https://img.shields.io/badge/Mobile-Safari_%26_Chrome-0A84FF?style=flat&logo=safari&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat&logo=nodedotjs&logoColor=white)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-6E7681?style=flat)

**在 Mac 上双击 `星愿圣诞树.html` 就能使用。** 用 Safari 或 Chrome 打开。网页自带 Three.js、画面和配乐，可以离线运行。要改代码或导出音乐，打开 `使用与打包.html`。

## 先做一份相册

1. 点一颗金色星星选照片，或点「添加照片」批量导入。共有 12 个位置，拖动树身可看到背面的星星。
2. 拖动图片调整构图，缩放或旋转，写一句话，然后点「存入星星」。在「管理照片」里可以调整顺序、填写首页祝福。
3. 点「保存与分享」预览效果。给朋友发**分享版**，给自己保存**可编辑版**。两种文件都保留背景音乐，均可单独运行。
4. 换 Mac、换浏览器或更改网页代码前，先下载可编辑版。在新版网页点「保存与分享 → 打开文件」载入它，确认照片和文字之后再保存。

选择照片和编辑都在本机进行。浏览器草稿跟当前浏览器和文件位置有关，移动文件后可能无法自动恢复。**源码包不包含你之前在其他浏览器中的草稿。** 可编辑版保留裁剪前的画面，请自行保管。导入时图片会按方向转正并转为 JPEG，长边最多 2048 像素，请另存相机原片。HEIC 需要浏览器支持解码，遇到问题可以在 Mac 的「预览」中另存为 JPEG。

### 操作与声音

- 鼠标左键拖动旋转，滚轮缩放，右键拖动平移。`R` 复位，`+` / `-` 调整远近。触屏用一指拖动、双指捏合或平移。
- 点金色星星翻开相框，左右滑动或按方向键换图，按 `Esc` 收起。已保存的分享版只翻看填入的照片。
- 首次点按后开始演奏。主画面右上角和相框左上角的音符都可以暂停、续播。切到后台会暂停，手动暂停后，点星星不会重新发声。
- 若没有声音，请再点音符，检查媒体音量、静音模式和蓝牙输出。聊天软件或 iPhone「文件」的预览窗口可能不会执行网页脚本。
- 无法使用 WebGL 2 时会显示轻量视图，仍可在正反两面查看和编辑照片。

## 在 Mac 上修改源码

### 只用浏览器

编辑 `src/`、`music/` 或 `art/` 后打开 `使用与打包.html`，选择整个 `StarWish` 文件夹，点击「下载新网页」。浏览器只在本地读取所需文件，生成新的空白模板。保存原有相册请用「下载可编辑版」。若浏览器没有文件夹选择功能，可使用 Chrome 或下面的命令。

### 使用终端

命令需要 Node.js 18 或更新版本，无需安装 npm 依赖。打开 Mac 的「终端」，输入 `cd` 和一个空格，把解压出的 `StarWish` 文件夹拖进终端，回车。运行

```sh
node tools/build.cjs
node tools/build.cjs --check
```

第一行重新生成根目录的 `星愿圣诞树.html` 和 `music/Christmas.mid`。第二行只读比对这两个文件，适合改完后检查。浏览器打包与命令行使用同一个 `tools/bundle.js`。直接修改生成好的 HTML 会在下次构建时丢失，请把长期改动放到源码中。

### 文件导航

| 想调整的内容 | 对应文件 |
| --- | --- |
| 界面文字、图标 | `src/template.html`、`src/symbols.html` |
| 主画面、弹窗、手机布局 | `src/styles.css`、`src/panels.css`、`src/phone.css`、`src/viewport.js` |
| 星星位置、画面构图 | `src/layout.js` 中的 `STAR_LAYOUT` 和 `framing` |
| 相机、材质和渲染 | `src/world.js`、`src/orbit.js` |
| 松枝、装饰、礼物与雪人 | `src/tree.js`、`src/decor.js`、`src/meadow.js` |
| 星星、灯光、飘雪、翻转相框 | `src/starlight.js`、`src/flight.js` |
| 触控、相册、裁剪和草稿 | `src/app.js`、`src/album.js`、`src/photos.js`、`src/storage.js` |
| 导入与导出相册 | `src/sharing.js` |
| 乐谱与音量 | `music/score.js`、`music/instruments.js`、`src/audio.js` |
| 冬夜全景和手写标题 | `art/winter.webp`、`art/writing.webp`，也可打开 `art/source/绘制素材.html` 重新绘制 |
| 轻量视图与星星坐标 | `src/fallback.js`、`art/front.webp`、`art/back.webp`、`art/points.json` |

`tools/bundle.js` 按顺序把树、装饰、地面、星光、相机插入 `src/world.js` 的 `// @scene-parts` 位置。这些场景文件共用一个作用域。调整星星位置后，请同步检查轻量视图的坐标。正反面素材是静态快照，构建命令不会重新拍摄。`art/cover.webp` 只用在辅助页面。

## 配乐《雪落星愿》

以传统圣诞旋律《祝你圣诞快乐》和《平安夜》编排，纯器乐，无人声。网页用 Web Audio 演奏，56 小节，循环约 1 分 52 秒。翻页时的小铃声跟随当前和弦。

| 文件 | 用途 |
| --- | --- |
| `music/雪落星愿.m4a` | 原版立体声试听文件，含自然余音，供 Mac 快速查看。独立试听版比网页背景音乐响约 4 dB |
| `music/Christmas.mid` | 标准 MIDI 类型 1，带速度、三拍子和段落标记，五个乐器轨分别为钢琴、钢片琴、竖琴、弦乐和低音 |
| `music/试听与导出.html` | 点击曲名分段试听。改好源码后刷新页面，点「生成 WAV」再下载，或直接下载更新后的 MIDI |
| `music/score.js` | 主旋律、和弦、配器和速度。旋律数组每一对数字代表 MIDI 音高与八分音符个数，60 是中央 C |
| `music/instruments.js` | `masterLevel` 为总音量，默认 1.5，改小可降低音量。`volumes` 控制五个声部 |
| `src/audio.js` | 首次点按、暂停、循环、后台恢复及翻照片时的铃声 |
| `music/midi.js`、`music/render.js` | MIDI 编码、离线立体声合成和 WAV 导出 |

在 GarageBand 新建空项目，将 `Christmas.mid` 拖到轨道区即可继续编辑各声部。MIDI 记录音符和演奏信息，音色由音乐软件决定。需要网页的合成音色时，使用试听页导出的立体声 WAV。网页直接读取打包时的乐谱和音色代码，替换 M4A 或 MIDI 不会改变网页演奏。修改后需重新打包 HTML。

## 手机浏览器适配

网页已针对主流手机浏览器（iOS Safari、Android Chrome 等）做了完整移动端适配，相关样式与逻辑位于 `src/phone.css` 与 `src/viewport.js`：

- **视口与安全区**：采用 `100dvh` 动态视口高度与 `env(safe-area-inset-*)` 安全区留白，避开刘海屏、灵动岛与底部手势条，并禁用页面下拉回弹与误触缩放。
- **横竖屏与窄屏布局**：针对竖屏、超窄屏与横屏手机自动切换圣诞树构图与弹窗排版（横屏时相册、裁剪、保存弹窗切换为双栏），并保证主要按钮与星星点击热区不少于 `44 × 44 px`。
- **触控与软键盘体验**：支持单指拖动旋转、双指捏合缩放/平移、相框左右滑动切图及照片双指裁剪；通过 `visualViewport` 监听虚拟键盘弹出，自动收起非必要控件，并将移动端输入框字号设为 `16px` 以避免 iOS 自动放大页面。
- **性能节流与降级兜底**：限制高分屏 WebGL 像素比并根据帧率动态调整清晰度，触屏静置时自动降低刷新率以减少耗电与发热；支持 WebGL 上下文丢失恢复，不支持 WebGL 2 时自动降级到支持左右滑动翻面的 2D 轻量视图。
- **音频与访问方式**：首次触控即可解锁 Web Audio 配乐，并在切换前后台时自动暂停与恢复（iOS 设备开启物理静音键时需关闭静音才能听到声音）。聊天软件内置预览或 iPhone「文件」可能不执行本地 HTML 脚本，手机访问建议将导出的 HTML 改名为 `index.html` 托管到静态站点（如 Cloudflare Pages、GitHub Pages、Netlify），或在同局域网下运行 `node tools/phone.cjs` 扫码用系统浏览器打开预览。

## 第三方库

`vendor/library.min.js` 内含 Three.js r180 及 OrbitControls、RoundedBoxGeometry 的所需部分。原始导出清单在 `vendor/exports.mjs`。预编译文件随工程提供，正常构建无需联网。Three.js 的 MIT 许可见 `vendor/THREE-LICENSE.txt`，生成网页中也保留了许可文本。
