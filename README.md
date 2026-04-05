# Temp Mail Aggregator

一个基于 `NestJS` 的临时邮箱聚合开发者 API 平台。

当前仓库状态：

- 已完成 Phase 1 的核心后端骨架
- 已具备多租户 API Key 鉴权、Provider 抽象、Mailbox CRUD 和 Message Sync 主链路
- 当前分支仍在继续推进剩余的 Phase 1 收尾任务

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

## Quickstart

1. `cp .env.example .env`
2. `npm install`
3. `npm run db:up`
4. `npm run prisma:generate`
5. `npx prisma migrate dev --name init_phase1_core`
6. `npm run prisma:seed`
7. 记录 seed 输出的 `apiKey`
8. `npm run start:dev`
9. 使用 `X-API-Key` 调用 `POST /v1/mailboxes`

## 当前下一步

1. 完成 Phase 1 的 provider listing、usage events 和收尾验证
2. 跑通完整的 E2E / build / smoke verification
3. 冻结 Phase 1 基线并准备进入下一阶段
