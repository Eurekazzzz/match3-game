# 宝石战争 —— Match-3 RPG / ジュエルウォーズ / Jewel Wars

> **[Play Online](https://eurekazzzz.github.io/match3-game/)** | **[Download .exe](https://github.com/Eurekazzzz/match3-game/releases)**

---

## 中文

### 简介

宝石战争是一款像素风三消 RPG 对战游戏，灵感来源于 **Puzzle Quest**。玩家通过三消棋盘蓄积法力、释放技能，在回合限制内击败所有敌人即可获胜。

纯前端 HTML5 + Canvas 实现，零依赖，浏览器直接打开即可游玩。

### 特色

- **4 种职业**：战士、法师、游侠、死灵法师，各有独特技能树和法力偏好
- **7 个关卡**：从教学到 BOSS 战，多波次递进难度
- **特殊宝石系统**：4 连生成闪电、T/L 形生成炸弹、5 连生成全色炸弹
- **像素风美术**：程序生成的 16x16 像素精灵，泰拉瑞亚风格森林主题
- **动态背景**：5 层视差滚动（天空/云层/远山/丘陵/前景草地）
- **8-bit 音效**：Web Audio API 合成的复古芯片音乐风格音效
- **回合制策略**：没有分数，核心是在有限回合内击杀所有怪物
- **可配置关卡**：策划无需写代码，修改 JS 配置文件即可设计新关卡和敌人

### 快速开始

**在线游玩**：直接访问 https://eurekazzzz.github.io/match3-game/

**本地运行**：
```bash
# 方式一：直接用浏览器打开
open index.html

# 方式二：启动本地服务器
python -m http.server 8080
# 访问 http://localhost:8080

# 方式三：Electron 桌面版
npm install
npx electron .
```

**打包为 .exe**：
```bash
npm install
npx electron-builder --win dir
# 输出在 dist/win-unpacked/宝石战争.exe
```

### 操作方式

- **鼠标点击**第一颗宝石选中，再点击相邻宝石完成交换
- **鼠标拖拽**直接拖动宝石到相邻位置
- **技能按钮**在左侧面板点击，法力足够时自动高亮
- **?按钮**右上角查看特殊宝石指南

### 项目结构

```
match3-game/
├── index.html                # 入口页面
├── css/style.css             # 森林像素风主题样式
├── js/
│   ├── config/               # 策划配置表（可直接修改）
│   │   ├── gems.js           #   宝石类型与匹配奖励
│   │   ├── heroes.js         #   英雄职业、技能、像素头像
│   │   ├── enemies.js        #   敌人属性与 AI 技能
│   │   ├── levels.js         #   关卡波次与回合限制
│   │   └── LEVEL_DESIGN_SOP.md  # 关卡设计 SOP 文档
│   ├── core/                 # 核心三消逻辑
│   │   ├── board.js          #   棋盘数据层
│   │   ├── matcher.js        #   匹配检测（3/4/5/T/L）
│   │   └── gravity.js        #   重力下落与补充
│   ├── battle/               # 回合制战斗系统
│   │   ├── hero.js           #   英雄实例
│   │   ├── enemy-instance.js #   敌人实例与 AI
│   │   └── battle.js         #   战斗流程控制器
│   ├── ui/                   # 渲染与交互
│   │   ├── sprites.js        #   像素精灵生成器
│   │   ├── renderer.js       #   Canvas 渲染器
│   │   ├── animator.js       #   宝石动画系统
│   │   ├── input.js          #   鼠标/触摸输入
│   │   ├── background.js     #   视差滚动背景
│   │   └── sound.js          #   8-bit 音效合成
│   ├── game.js               #   游戏总控制器
│   └── main.js               #   入口脚本
├── electron-main.js          # Electron 桌面版入口
└── package.json              # 项目配置与构建脚本
```

### 技术栈

- **前端**：HTML5 Canvas 2D，IIFE + 命名空间模式（兼容 file:// 协议）
- **美术**：程序化生成 16x16 像素精灵，无外部图片资源
- **音效**：Web Audio API 实时合成，无外部音频文件
- **桌面版**：Electron 打包为 Windows .exe
- **零构建依赖**：无需 webpack/vite，浏览器直接运行

---

## 日本語

### 概要

ジュエルウォーズは **Puzzle Quest** にインスパイアされたピクセルアート風マッチ3 RPG です。プレイヤーはマッチ3パズルでマナを蓄積し、スキルを発動して、ターン制限内にすべての敵を倒すことで勝利します。

HTML5 + Canvas のみで実装されており、外部依存なし。ブラウザで直接プレイできます。

### 特徴

- **4つの職業**：戦士、魔法使い、レンジャー、ネクロマンサー（それぞれ固有スキルとマナ属性）
- **全7ステージ**：チュートリアルからボス戦まで、複数ウェーブの段階的難易度
- **特殊ジェムシステム**：4連でライトニング、T/L型でボム、5連でカラーボム生成
- **ピクセルアート**：プログラム生成の16x16スプライト、テラリア風の森テーマ
- **視差スクロール背景**：5層（空/雲/遠山/丘陵/前景の草原）
- **8-bit効果音**：Web Audio APIによるレトロチップチューン風サウンド
- **ターン制戦略**：スコアなし、制限ターン内の全敵撃破が勝利条件
- **設定ファイルで編集可能**：JSの設定ファイルを編集するだけで新ステージや敵を追加可能

### クイックスタート

**オンラインプレイ**：https://eurekazzzz.github.io/match3-game/

**ローカル実行**：
```bash
# ブラウザで直接開く
open index.html

# またはローカルサーバーを起動
python -m http.server 8080
```

**Windows .exe へのパッケージ化**：
```bash
npm install
npx electron-builder --win dir
```

### 操作方法

- **クリック**：ジェムを選択し、隣接するジェムをクリックして交換
- **ドラッグ**：ジェムを隣接位置へドラッグ
- **スキルボタン**：左パネルのボタンをクリック（マナが足りると自動ハイライト）
- **?ボタン**：右上の?で特殊ジェムガイドを表示

---

## English

### Overview

Jewel Wars is a pixel-art Match-3 RPG inspired by **Puzzle Quest**. Players match gems on a board to accumulate mana, cast skills, and defeat all enemies within a turn limit to win.

Built with pure HTML5 + Canvas. Zero dependencies. Runs directly in any modern browser.

### Features

- **4 Hero Classes**: Warrior, Mage, Ranger, Necromancer — each with unique skills and mana preferences
- **7 Levels**: Tutorial to boss fights with multi-wave progressive difficulty
- **Special Gem System**: Match-4 creates Lightning, T/L-shapes create Bombs, Match-5 creates Color Bombs
- **Pixel Art**: Procedurally generated 16x16 sprites with a Terraria-inspired forest theme
- **Parallax Background**: 5 scrolling layers (sky/clouds/mountains/hills/foreground)
- **8-bit Sound Effects**: Retro chiptune sounds synthesized via Web Audio API
- **Turn-Based Strategy**: No score system — win by eliminating all enemies within the turn limit
- **Configurable Levels**: Designers can create new levels and enemies by editing JS config files

### Quick Start

**Play Online**: https://eurekazzzz.github.io/match3-game/

**Run Locally**:
```bash
# Open directly in browser
open index.html

# Or start a local server
python -m http.server 8080
```

**Package as Windows .exe**:
```bash
npm install
npx electron-builder --win dir
```

### Controls

- **Click**: Select a gem, then click an adjacent gem to swap
- **Drag**: Drag a gem to an adjacent position
- **Skill Buttons**: Click in the left panel (highlighted when mana is sufficient)
- **? Button**: View the special gem guide (top-right corner)

### Architecture

```
config/     Data layer — JSON-like config tables (editable by designers)
core/       Logic layer — board operations + match algorithms (pure, no side effects)
battle/     Business layer — turn-based combat rules (event-driven)
ui/         Presentation layer — Canvas rendering, animation, input, sound
game.js     Glue layer — connects battle ↔ ui
```

### Tech Stack

- **Frontend**: HTML5 Canvas 2D, IIFE + namespace pattern (file:// compatible)
- **Art**: Procedurally generated 16x16 pixel sprites (no external images)
- **Audio**: Web Audio API real-time synthesis (no external audio files)
- **Desktop**: Electron packaging for Windows .exe
- **Zero Build Dependencies**: No webpack/vite — runs directly in browser

---

## License

MIT
