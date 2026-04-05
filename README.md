# Temp Mail Aggregator

一个基于 `NestJS` 的临时邮箱聚合开发者 API 平台。

当前仓库状态：

- 已完成 Phase 1 的核心后端骨架
- 已具备多租户 API Key 鉴权、Provider 抽象、Mailbox CRUD、Message Sync、Provider Listing 和基础 usage events
- 已完成 Phase 1 的验证与基线冻结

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

1. 进入下一阶段能力建设
2. 补强队列化、Webhook、附件和更完整的可观测性
3. 评估是否开始整理 PR / 合并流程
