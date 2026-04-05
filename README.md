# Temp Mail Aggregator

一个基于 `NestJS` 的临时邮箱聚合开发者 API 平台。

当前仓库状态：

- 已完成架构与三阶段实施文档
- 已初始化 Git 仓库
- 尚未开始 NestJS 工程初始化和业务代码实现

## 文档

架构文档位于 `docs/architecture/`：

- `2026-04-05-temp-mail-platform-overview.md`
- `2026-04-05-phase-1-core-developer-api.md`
- `2026-04-05-phase-2-platform-hardening.md`
- `2026-04-05-phase-3-scale-and-business.md`

## 计划技术栈

- `NestJS`
- `PostgreSQL`
- `Prisma`
- `Swagger / OpenAPI`
- 第二阶段引入 `Redis` 和 `BullMQ`

## 当前下一步

1. 基于 Phase 1 文档生成任务级实施计划
2. 初始化 NestJS 工程骨架
3. 落地多租户、API Key、Provider 抽象和邮箱同步主链路
