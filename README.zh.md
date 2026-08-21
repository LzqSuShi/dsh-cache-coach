# dsh-cache-coach

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的前缀缓存教练。每次模型请求后，它给实际送达的 system-prompt 段、工具 schema、运行时 context 做指纹，标出 **第一个发生变化的贡献**，并对照服务商返回的 `cacheReadTokens`。

DeepSeek 按未命中的输入计费。社区里已有命中率面板；这个插件回答的是 **这一步为什么 miss**。

用 `dsh plugin add` 安装。不依赖 harness 源码树，运行时没有 `@deepseek-ai/*` 依赖。

[English](README.md) | 中文

## 安装

```sh
dsh plugin --profile web add github:LzqSuShi/dsh-cache-coach
```

或克隆后从本地目录导入：

```sh
git clone https://github.com/LzqSuShi/dsh-cache-coach.git
cd dsh-cache-coach
npm install
npm test
dsh plugin --profile web add .
```

重启 `dsh web`。确认组合树里有这一行：

```sh
dsh --profile web --dump-config
```

应出现 `id: cache-coach` / `name: dsh-cache-coach`。

pnpm >=10 第一次从 git 安装时可能要求允许 `prepare`（TypeScript 构建）。

## 使用

装上并重启 `dsh web` 后，输入框下方会出现一条 **缓存教练** 状态（和余额插件同一排）：

- 冷启动 / 前缀稳定 / miss 会自己更新，不用喊工具名。
- 点状态看原因；点「隐藏」关掉，再点小标签打开。
- 仍可用 **`/cache-coach`** 或让模型调用 **`cache_coach_report`** 看完整前缀地图。

## 测什么

| 层 | 来源 | 意义 |
|---|---|---|
| System 段 | `system-prompt/assemble` | 拼成 system prompt。下标 0 被改写，几乎整段无法复用。 |
| Tools | 同一次 assembly 的 `tools` | MCP 工具目录抖动常会打爆 schema 前缀。 |
| Runtime context | assembly `contexts` | 时间 / cwd / 记忆注入会变成 user-role 快照，坐在请求前缀里。 |
| 服务商命中 | `assistant/message` 的 `usage.cacheReadTokens` | DeepSeek（或其他上报 cache-read 的适配器）的实测。 |

第一个不一致点就是 bust 点。在冻结前缀之后追加会标成 `appended`（便宜）；改写第 0 段最贵。

修复建议按名字匹配：`time-context` / `cwd` 放到后面并拉长刷新；`memory` / `wiki` 在会话开始冻一份快照；tools 保持 eager 目录稳定。

## 配置

| 字段 | 默认 | 含义 |
|---|---|---|
| `injectAdvice` | `false` | 为 true 时，在 bust 之后给下一次请求注入一行稳定说明。默认关闭。 |
| `maxSessions` | `32` | 内存中会话轨迹的 LRU 上限。 |
| `maxSteps` | `40` | 每个会话保留的 assembly 步数。 |

非法配置会在加载时失败。不写文件、不联网、不碰凭据。

## 开发

```sh
npm install
npm run check
```

## License

MIT