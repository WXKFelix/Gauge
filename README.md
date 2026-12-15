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
- 记录存放在浏览器 localStorage，键为 `quantified-life:journal:v1:<昵称>`。昵称没有身份验证，同一浏览器使用相同昵称可查看记录。退出不会删除，清除站点数据会丢失记录。当前仪表、坐标和领航计划仍由同一浏览器共享。
