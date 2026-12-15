# BEARING

**BEARING** 是用数据帮助每个人管理和提升人生的 Web/App 客户端（React、TypeScript、Vite）——仪表盘展示用户关心的维度，并说明每项指标「为何有用」。

概念说明见 [docs/量化人生概念.md](docs/量化人生概念.md)。

**量化人生 APP** 完整设计（独立文档）：

| 文档 | 路径 |
|------|------|
| 产品文档 | [docs/量化人生APP-产品文档.md](docs/量化人生APP-产品文档.md) |
| UI 设计文档 | [docs/量化人生APP-UI设计文档.md](docs/量化人生APP-UI设计文档.md) |
| 开发文档 | [docs/量化人生APP-开发文档.md](docs/量化人生APP-开发文档.md) |
| UI 可视化图鉴 | [docs/量化人生APP-UI可视化图鉴.md](docs/量化人生APP-UI可视化图鉴.md) |

## Tech stack

- [Vite](https://vitejs.dev/) 5 for dev server and bundling
- [React](https://react.dev/) 18 + TypeScript
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) for unit/component tests

## Getting started

Requirements: Node.js 20+ (developed on Node 22) and npm.

```bash
npm ci        # install exact dependencies from package-lock.json
npm run dev   # start the dev server at http://localhost:5173
```

## Scripts

| Command            | Description                                        |
| ------------------ | -------------------------------------------------- |
| `npm run dev`      | Start the Vite dev server on port 5173.            |
| `npm run build`    | Type-check (`tsc --noEmit`) and build to `dist/`.  |
| `npm run preview`  | Preview the production build on port 4173.         |
| `npm test`         | Run the unit and component test suites once.       |
| `npm run test:watch` | Run tests in watch mode.                         |
| `npm run typecheck` | Type-check without emitting.                       |

## Project structure

```
src/
  components/
    Gauge.tsx          # SVG gauge component
    Gauge.test.tsx     # component tests
  gauge-utils.ts       # pure geometry/color helpers
  gauge-utils.test.ts  # unit tests for the helpers
  quantified-life.ts   # 量化人生模型（多巴胺、阶段、意义分）
  quantified-life.test.ts
  App.tsx              # 量化人生仪表盘
  main.tsx             # React entry point
  index.css            # styles
```

## Cloud Agent environment

This repository is configured for Cursor Cloud Agents via
[`.cursor/environment.json`](.cursor/environment.json):

- `install`: `npm ci`
- `terminals`: runs `npm run dev` so the dashboard is available while an agent works.

## 每日回顾

在 `cursor/quantified-life-dev` 上开发。顶栏「记今天」打开指标页的自评与记录区，已移除随机漂移。调整滑块会更新当前仪表和建议，历史回顾只收录主动保存的数据。

- 每个本地自然日保留一条记录。可只写文字，问题按首页选中的关注方向轮换。更新文字默认保留原自评。
- 近 7 天按本机日历统计，比较第一天和最后一天有自评的数值。「—」代表没有自评，0 是有效自评。展开「全部记录」可以回看或删除单日记录。

## 本地空间与今日蓝图

使用 HTTPS 或 localhost 打开，需允许浏览器本地存储。首次使用或从旧版升级时，选择「首次使用或升级 · 创建本地空间」，输入昵称和至少 8 位的独立口令。以后使用相同的两项信息进入。会话保存在当前标签页，公用设备请主动退出。

- 新空间只有一个起点。仪表和年龄的初始值是示例，可在「指标」调整。创建时可以确认复制旧版共享状态与同名日记，旧数据保持原样。共享设备上不要导入他人数据。
- 本地空间用昵称和口令经 PBKDF2 派生的标识区分，应用不保存原始口令。数据仍是明文，无法防止能访问浏览器存储的人读取。默认仅保存在本机，不支持找回口令。自托管部署可启用手动加密同步。清除站点数据会丢失记录。
- 在「今日」填写城市、身份和愿景，选择一个每周时间目标。工作时间按上限比较，其他方向按下限比较。实际时长由本人更新。每日行动可以撤销，按本地日期重新开始，独立于领航计划。

## 加密备份与换机

1. 在「今日」底部展开「下载加密备份」。先保存正在编辑的日记和蓝图，再设置独立的备份口令，下载 `.bearing` 文件。将文件和口令分开保管。
2. 在另一台设备的登录页选择「从备份恢复」，选择文件并输入备份口令。核对备份时间、日记天数、坐标数量和蓝图状态。
3. 输入新空间昵称与空间口令并确认。当前浏览器已有相同空间时会拒绝写入。恢复后用新空间的凭据进入，旧设备上的原件不变。

备份包含当前空间已保存的应用状态、日记和蓝图，不含会话或空间口令。文件上限 32 MiB，导入还受浏览器存储配额限制。备份只在本机处理，不自动同步。备份口令无法找回，本地存储仍为明文。

文件格式 v1 使用 8 字节 BEARING1 标识、16 字节随机盐、12 字节随机 IV 和带认证标签的 AES-256-GCM 密文。标识参与认证，口令经 PBKDF2-SHA256 迭代 600000 次派生密钥。

## 八维生活自评

从「今日 → 选择自评维度」或「记今天」进入。身体健康、心理状态、财务安全、职业发展、人际关系、个人成长、时间自由、生活体验均可跳过。每项按当天满意程度打 0–10 分，选填权重 1、2 或 3，点击「保存今日记录」生效。可单独保存自评，也可以只写文字。

- 加权均分为各项分数与权重乘积之和除以已填权重之和。0 是有效评分，未填项不参与。不同日期记录的项目和权重可能不同，建议在近 7 天图表里按同一维度回看。
- 次日只沿用每项最近一次保存的权重。已有日记和原有指标计算保持不变。八维记录随加密备份一起迁移，请使用支持八维自评的版本恢复。
- 今日页只在有低于 6 分的维度时提供一条行动建议，优先选择（10 − 评分）× 权重最高的低分项。这个规则仅用于自我回顾，不提供医学诊断。

## 今日行动与一周时间

- 创建空间后可直接选择散步、读书或陪伴家人。点选后会加入蓝图，实际做完再点「标记完成」。编辑目标可修改触发时机，例如晚饭后。这个提示只在页面展示，不发送通知。
- 「＋ 添加目标」允许同时安排自由时间、陪伴家人、学习成长、工作时间上限、运动、朋友联系，每个方向限一项。编辑同一方向会保留日期；更换方向或移除目标后，原完成日期仍保留在回顾中。最后一个目标可以改换方向。
- 近 7 天按本地日期滚动计算。总天数按日期去重，各项目分别统计。仅计入当前目标，旧版单目标只能继承最后一次保存的完成日期。
- 展开「我的一周 · 168 小时」，填入每周睡眠、通勤、吃饭与家务、其他固定安排。当前和目标分别按 168 减去固定安排与已填写目标的对应时长计算。工作上限按预算占用计入，未估时的目标单独标出。时长为个人估计，避免重复统计。
- 备份包含多目标、完成日期和已保存的时间安排。请使用支持多目标的版本恢复。

[两周试用与反馈方法](./docs/今日行动试用.md)

## 每周回顾

在「今日」展开「每周回顾」。周一为一周起点，本周统计到今天，往期按完整自然周查看。行动次数按方向和日期去重累计，同一天做多项只计一个行动日。旧版本已清除的日期无法补回。日记正文默认折叠。

每个维度按实际评分日求平均，不用其他维度的权重。和前一周的同一星期范围相比，双方都至少有两天评分才显示差值。记录不足时显示横线，不把没记录的日期算成零分。建议优先参考本周至少记录两天、均分低于 6 的最低分维度，其余情况提供通用建议。

可采用或改写建议，点击「留给下周」。下周一至周日，首页会显示这句话。它不会自动加入蓝图、发送通知或要求打卡。计划按周保存在当前空间并随加密备份迁移。

### 地图、季度目标和跨设备备份

在旅程地图上选点并保存回忆，在「领航」设定本季度最多三个目标，在「节点」比较两种选择的时间和现金流。指标页可调整意义分权重和仪表可见性。请妥善保管明文 JSON、CSV 导出文件，迁移空间时使用加密备份。

[验收记录与自托管说明](./docs/验收记录.md)包含离线使用条件、同步限制和浏览器回归命令。
