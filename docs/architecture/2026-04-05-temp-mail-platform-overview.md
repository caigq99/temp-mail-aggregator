# Temp Mail Aggregator Platform Overview

## 文档目的

本文档定义临时邮箱聚合开发者平台的完整产品边界、核心架构、阶段目标、模块拆分、数据模型总览、实施顺序和阶段验收标准。

当前约束：

- 技术栈固定为 `NestJS`
- 产品形态固定为 `开发者 API 平台`
- 平台模型固定为 `多租户 + 每租户多 API Key`
- Provider 策略固定为 `默认隐藏，但允许显式指定 Provider`

## 产品目标

平台对接多个临时邮箱 Provider，对内统一会话、邮箱、邮件和同步模型，对外暴露稳定一致的 REST API。

平台核心价值：

- 为调用方提供统一、稳定、可版本化的邮箱 API
- 隔离各 Provider 的站点差异、状态差异和接口波动
- 将收件箱和邮件同步到自有存储，降低对底层站点实时可用性的强依赖
- 为后续多租户治理、配额、Webhook、计费和商业化留出清晰演进路径

## 非目标

以下能力不属于第一阶段必须交付的范围：

- 面向终端用户的完整网站前端
- 一开始即拆分微服务
- 一开始即做复杂计费、全球多活和代理池调度
- 把 Provider 的原始字段和内部实现细节直接暴露给调用方

## 核心原则

1. 调用方只访问平台 API，不直接访问第三方 Provider。
2. Provider 的 cookie、token、recovery key 等敏感状态只保存在服务端。
3. Provider 差异只允许存在于 adapter 层，不允许泄露到业务层和 API 层。
4. 邮件读取默认从本地数据库返回，不依赖实时透传 Provider。
5. 所有资源都必须按租户隔离。
6. 所有公开 API 都必须具备清晰的错误码、文档和版本化策略。

## 总体架构

```mermaid
flowchart TD
    Client["Developer Client"] --> API["NestJS API Layer"]
    API --> Auth["Auth / Tenant Context"]
    API --> Mailboxes["Mailbox Module"]
    API --> Messages["Message Module"]
    API --> Providers["Provider Router / Registry"]
    Mailboxes --> Storage["Prisma + PostgreSQL"]
    Messages --> Storage
    Providers --> Adapters["Provider Adapters"]
    Adapters --> ProviderA["Provider A"]
    Adapters --> ProviderB["Provider B"]
    Sync["Sync Worker / Queue"] --> Providers
    Sync --> Storage
    Usage["Usage / Audit"] --> Storage
    Webhooks["Webhook Worker"] --> Storage
```

## 模块划分

| 模块 | 职责 | 备注 |
|---|---|---|
| `app` | 应用装配、全局中间件、异常过滤器、Swagger | 统一入口 |
| `config` | 环境变量、密钥、运行参数 | 启动期校验 |
| `auth` | API Key 鉴权、租户上下文注入、Scope 校验 | 平台入口 |
| `tenants` | 租户实体、状态管理、套餐关联 | 多租户基础 |
| `api-keys` | Key 创建、哈希存储、吊销、最后使用时间 | 不存明文 |
| `providers` | Provider 注册、能力声明、选路、健康治理 | 统一抽象 |
| `provider-adapters` | 第三方站点适配器实现 | 每站一个 adapter |
| `mailboxes` | 创建邮箱、查询邮箱、删除邮箱、生命周期管理 | 平台资源 |
| `messages` | 邮件列表、邮件详情、搜索、附件入口 | 统一读模型 |
| `sync` | 同步任务、重试、并发控制、游标管理 | 异步工作流 |
| `webhooks` | 事件订阅、投递、签名、重试、死信 | 第二阶段核心 |
| `usage` | 用量、审计、统计、计费基础事件 | 运营基础 |
| `billing` | 套餐、订阅、账单、支付联动 | 第三阶段核心 |
| `admin` | 内部运营后台接口和运维能力 | 第三阶段核心 |
| `common` | 错误码、分页、工具类、加密、日志封装 | 公共设施 |

## 数据模型总览

| 实体 | 说明 |
|---|---|
| `Tenant` | 平台租户主体 |
| `ApiKey` | 某租户下的访问凭证 |
| `Provider` | 底层邮箱来源站点 |
| `Mailbox` | 平台统一邮箱资源 |
| `ProviderSession` | 邮箱在某 Provider 的敏感会话状态 |
| `Message` | 统一邮件实体 |
| `MessageBody` | 邮件正文和头信息存储 |
| `MessageAttachment` | 邮件附件元数据和下载对象 |
| `SyncJob` | 同步执行记录 |
| `Webhook` | 回调订阅实体 |
| `WebhookDelivery` | Webhook 投递记录 |
| `UsageEvent` | 用量与审计事件 |
| `Plan` | 套餐定义 |
| `Subscription` | 订阅状态 |
| `Invoice` | 账单与明细 |

## API 设计总约束

- 路径前缀：`/v1`
- 鉴权方式：`X-API-Key`
- 统一返回：`data`, `error`, `meta`
- 分页模式：推荐 `cursor + limit`
- 创建操作建议支持：`Idempotency-Key`
- 错误码统一命名，不透传 Provider 原始错误
- 对外允许可选 `provider` 参数，但不是强制参数

## 安全基线

- API Key 只存哈希，不存明文
- Provider 会话状态加密存储
- 所有资源默认带 `tenantId` 隔离
- 不向外部返回 Provider 的内部 cookie、token、recovery key
- 关键操作保留审计日志
- 敏感配置必须经过启动期 schema 校验

## 三阶段规划

### Phase 1: Core Developer API

目标：

- 建立统一 Developer API
- 跑通至少 2 个 Provider
- 支持创建邮箱、同步、邮件读取、删除邮箱
- 建立多租户、API Key、基础用量和 Swagger

退出标准：

- 外部开发者仅通过 API Key 和 API 即可完成核心闭环
- 相同 API 能稳定服务不同 Provider
- 平台具备基础幂等、隔离和文档

### Phase 2: Platform Hardening

目标：

- 让平台从“能用”升级为“稳定、可运营、可集成”
- 引入限流、配额、Webhook、Redis/BullMQ、Provider 健康治理、附件支持和可观测性

退出标准：

- 同步和 Webhook 均具备可靠队列与重试
- 限流、配额、健康治理和降级策略生效
- 某个 Provider 或下游端点异常时平台整体仍可控

### Phase 3: Scale & Business

目标：

- 让平台具备商业化、规模化、运营化能力
- 完成套餐、订阅、账单、控制台、风控、成本治理和多区域演进

退出标准：

- 平台可按套餐和账单运营
- 开发者具备自助接入与管理能力
- 运维和商业决策有完整数据基础

## 阶段依赖关系

```mermaid
flowchart LR
    P1["Phase 1\nCore Developer API"] --> P2["Phase 2\nPlatform Hardening"]
    P2 --> P3["Phase 3\nScale & Business"]
```

更细粒度依赖：

| 上游能力 | 下游能力 |
|---|---|
| 租户与 API Key | 限流、配额、套餐、账单 |
| Provider Adapter 抽象 | 自动选路、健康治理、熔断、高级调度 |
| Mailbox / Message 统一模型 | Webhook、附件、搜索、归档 |
| UsageEvent | 配额、运营统计、账单、成本分析 |
| SyncJob | 重试队列、死信、增量同步、调度优化 |

## 推荐实施顺序

1. Phase 1 先完成最小闭环，不并行插入第二阶段需求。
2. 在 Phase 1 稳定后，再将同步和 Webhook 队列化。
3. Phase 2 完成后，再引入套餐、账单和控制台。
4. 高级路由、代理池、多区域和成本调度只在稳定平台之上推进。

## 建议里程碑

| 里程碑 | 说明 | 交付物 |
|---|---|---|
| `M1` | 工程骨架和多租户鉴权跑通 | NestJS 工程、Prisma、Swagger、Tenant/API Key |
| `M2` | 第一个 Provider 打通 | 创建邮箱、同步、查询邮件 |
| `M3` | 第二个 Provider 接入并验证抽象 | 多 Provider 统一模型 |
| `M4` | Core Developer API 完成 | Phase 1 完整闭环 |
| `M5` | 队列、Webhook、限流和配额上线 | Phase 2 主体能力 |
| `M6` | 健康治理、附件、可观测性完善 | Phase 2 完成 |
| `M7` | 套餐、订阅、账单完成 | Phase 3 商业化主体 |
| `M8` | 控制台、风控、成本治理和高可用 | Phase 3 完成 |

## 文档目录

| 文档 | 作用 |
|---|---|
| `2026-04-05-temp-mail-platform-overview.md` | 总设计文档 |
| `2026-04-05-phase-1-core-developer-api.md` | 第一阶段实施文档 |
| `2026-04-05-phase-2-platform-hardening.md` | 第二阶段实施文档 |
| `2026-04-05-phase-3-scale-and-business.md` | 第三阶段实施文档 |

## 当前仓库状态说明

当前工作目录不是 git 仓库，因此本次仅生成文档文件，不执行 commit。
