# DinoGo · 恐龙英语

围绕「**英语闯关 → 获得成长值 / 星星 → 恐龙进化 → 解锁背景 / 究极体 / 幸运转盘 → 单词本与图鉴收集**」设计的 3–6 岁儿童英语学习 PWA。

## 快速开始

```powershell
node build.mjs      # 从 app/ 增量构建 PWA 到 dist/
node serve.mjs dist 8080
```

支持 `?fresh=1` 清空本地存档，便于演示。

## 目录结构

```text
app/
├── index.html                   # 页面入口与 CSS/JS 加载清单（build.mjs 唯一事实源）
├── manifest.webmanifest         # PWA 清单
├── sw.js                        # 离线缓存 Service Worker
├── css/                         # 分模块样式（base/home/map/quiz/quiz-types/result/game/words-dex/collect/overlays/responsive）
├── frame/                       # 应用外壳与 4 个 Tab
│   ├── core/                    # 内核模块（utils/visual/data/words/state/ui/events/boot/sfx）
│   ├── home.js                  # Tab 1：恐龙乐园 + 成长档案 + 蛋巢任务
│   ├── map.js                   # Tab 2：浮空岛闯关地图 + 每日随机挑战
│   ├── route-sheet.js           # 横向绘本长卷关卡路线图抽屉
│   ├── words-dex.js             # Tab 3：单词本（A–Z 贴纸册）+ 恐龙图鉴组件
│   └── collect.js               # Tab 4：背景与究极体收藏
├── game/                        # 游戏核心逻辑
│   ├── theme-registry.js        # 主题注册器（defineDinoTheme）与场景上下文
│   ├── dynamic-engine.js        # 关卡组卷、难度分层与每日挑战调度引擎
│   ├── quiz-runner.js           # 答题页控制器与统一结算流程
│   ├── result.js                # 闯关结算与恐龙进化演出
│   ├── lucky-wheel.js           # 旅程宝箱与 Dingo 恐龙幸运大转盘
│   ├── wrong-bank.js            # 智能错题库（答错收录、连对 2 次毕业）
│   └── types/                   # 6 种独立题型（common/pic/action/listen/dialog/dialog-templates/feed/memory/index）
├── data/                        # 纯数据层
│   ├── word-library.js          # 全局词库唯一事实源
│   ├── ana-manifest.js          # 语音索引清单
│   └── themes/                  # 主题词表与路线配置（animal/school/travel）
└── assets/                      # 纯静态媒体层
    ├── fonts/                   # 品牌字体（ZCOOLKuaiLe.woff2）
    ├── images/                  # icons / background / dino / words（全 WebP）
    └── sounds/voice/ana/        # 美音童声 Ana 语音 MP3
```

## 核心玩法（6 种题型）

每关固定 5 道题，答对 1 题得 1★，按题型轮换减少视觉疲劳：

1. **看图认词（`pic`）**：合并名词与颜色认知，带 50% 概率「剪影猜猜看」揭秘变体。
2. **听音找动作（`action`）**：播英文动词，从带轻量 CSS 微动效的动作图卡中点选。
3. **听音翻牌配对（`memory`）**：启蒙 2×2 图配图、普通 2×3 图配词，翻开即朗读。
4. **听音戳泡泡（`listen`）**：听单词戳破浮空泡泡，解救小动物。
5. **动物喂食（`feed_animal`）**：按食性与栖息地给动物投喂爱吃的食物。
6. **情景对话（`dialog`）**：后半程关卡末题与最终 BOSS 关专属，支持角色互动与整句问答。

## 养成与奖励循环

```text
闯关答题 ──► 成长值 +24/题 · 星星 +1/题
   ▲                    │
   │                    ▼
每日飞艇 ◄── 恐龙进化（蛋 → 幼龙 → 少年龙 → 成年龙 → 霸王龙）
                        │
                        ▼
           星星兑换背景 / 究极体机甲 / 恐龙大转盘
```

| 形态 | 成长值门槛 | 阶段 |
| --- | --- | --- |
| 恐龙蛋 | 0 | 孵化期 |
| 幼龙 | 60 | 幼年期 |
| 少年龙 | 250 | 成长期 |
| 成年龙 | 600 | 成熟期 |
| 霸王龙 | 1,200 | 完全体 |
| 超级霸王龙 / 机甲图鉴 | 2,000（开放 10★/只兑换） | 究极体 |
