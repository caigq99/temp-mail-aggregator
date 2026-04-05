# Phase 1: Core Developer API

## 阶段目标

交付一个可被外部开发者稳定调用的统一临时邮箱 API 平台，具备多租户、每租户多 API Key、统一邮箱模型、统一邮件读取模型和至少 2 个可用 Provider。

## 范围

本阶段包含：

- NestJS 工程骨架
- PostgreSQL + Prisma
- 多租户
- 每租户多 API Key
- Provider 抽象与注册
- 自动选路与可选显式指定 Provider
- 创建邮箱
- 邮箱列表与详情
- 手动和定时同步
- 邮件列表与详情读取
- 删除邮箱
- 基础用量与审计
- Swagger / OpenAPI
- 核心测试基线

本阶段不包含：

- 计费
- Webhook
- Redis/BullMQ 强依赖
- 附件
- 高级搜索
- 运营后台

## 模块边界

| 模块 | 本阶段职责 |
|---|---|
| `config` | 环境变量与加密密钥校验 |
| `auth` | API Key Guard、TenantContext |
| `tenants` | 租户基础实体与状态 |
| `api-keys` | Key 生成、哈希、吊销 |
| `providers` | Registry、Router、能力声明 |
| `provider-adapters` | 至少两个 Provider adapter |
| `mailboxes` | 创建、查询、删除邮箱 |
| `messages` | 邮件列表、邮件详情 |
| `sync` | 手动同步与定时同步 |
| `usage` | 基础事件打点与审计 |
| `common` | 错误码、分页、统一响应 |

## 主要数据表

| 表 | 用途 |
|---|---|
| `tenants` | 租户主体 |
| `api_keys` | API Key 存储与状态 |
| `providers` | Provider 元信息 |
| `mailboxes` | 平台邮箱资源 |
| `provider_sessions` | 加密 Provider 会话状态 |
| `messages` | 邮件头与索引字段 |
| `message_bodies` | 正文和头部大字段 |
| `sync_jobs` | 同步执行记录 |
| `usage_events` | 基础用量与审计 |

## API 总览

- `POST /v1/mailboxes`
- `GET /v1/mailboxes`
- `GET /v1/mailboxes/:id`
- `POST /v1/mailboxes/:id/sync`
- `GET /v1/mailboxes/:id/messages`
- `GET /v1/messages/:id`
- `DELETE /v1/mailboxes/:id`
- `GET /v1/providers`
- `GET /health`
- `GET /ready`

## Implementation Status

- [x] NestJS scaffold
- [x] Prisma schema and PostgreSQL integration
- [x] Multi-tenant API key auth
- [x] `mail.tm` adapter
- [x] `mail.gw` adapter
- [x] Mailbox CRUD
- [x] Mailbox sync
- [x] Unified message reads
- [x] Swagger
- [x] Usage events

## 功能清单

### 1. 工程初始化与全局约束

目标：

- 建立可长期维护的 NestJS 工程骨架和全局运行约束。

实现：

- 初始化 `NestJS + Prisma + Swagger + class-validator + @nestjs/schedule`
- 开启全局 `ValidationPipe`
- 建立统一异常过滤器、响应拦截器和错误码
- 加入 `health` 和 `ready` 端点

验证条件：

- 应用能正常启动
- DTO 校验错误输出统一结构
- Swagger 可打开
- 未处理异常不会泄露内部栈信息

完成标准：

- 工程具备统一启动、错误处理和文档能力

### 2. 配置与敏感信息管理

目标：

- 确保数据库连接、加密密钥和运行参数可校验、可追踪。

实现：

- 为数据库、加密、调度、超时、端口定义配置 schema
- 提供 `CryptoService` 用于加密 `provider_sessions`
- 启动时验证关键环境变量是否存在

验证条件：

- 缺失关键环境变量时应用拒绝启动
- 敏感 Provider 状态不会以明文写库

完成标准：

- 配置错误能在启动期暴露

### 3. 租户模型

目标：

- 建立所有资源的租户归属边界。

实现：

- 设计 `tenants` 表
- 状态至少支持 `active` 与 `suspended`
- 所有业务查询默认带 `tenantId`

验证条件：

- 被暂停的租户无法调用业务接口
- 租户间邮箱和邮件不可串读

完成标准：

- 租户成为平台所有业务资源的强约束

### 4. API Key 鉴权

目标：

- 让所有公开 API 通过 API Key 进入，并携带租户上下文。

实现：

- 设计 `api_keys` 表
- 生成带前缀的 API Key，数据库只存 `keyHash`
- 提供 Guard 校验 `X-API-Key`
- 更新 `lastUsedAt`
- 支持 Key 吊销

验证条件：

- 有效 Key 可访问接口
- 无效或吊销 Key 返回统一 `401/403`
- 数据库中找不到明文 Key

完成标准：

- 所有开发者 API 均已受鉴权保护

### 5. Provider 抽象与注册

目标：

- 用统一接口封装底层站点差异。

实现：

- 定义 `ProviderAdapter` 抽象
- 定义 `ProviderRegistry`
- 每个 Provider 声明 `code`, `status`, `priority`, `capabilities`
- 至少实现两个 Provider adapter

验证条件：

- 新增 Provider 不需要改动 Mailbox/Message 控制器
- 某 Provider 不支持的能力会返回明确平台错误

完成标准：

- Provider 差异被限制在 adapter 层

### 6. Provider 自动选路

目标：

- 未指定 Provider 时自动选择可用 Provider，指定时执行显式校验。

实现：

- 路由依据：`enabled + priority + capability`
- 显式指定 `provider` 时校验存在、启用和能力匹配
- 将最终路由结果写入 `mailboxes.provider_id`

验证条件：

- 未指定 Provider 时能选出稳定候选
- 指定不可用 Provider 时返回可预测错误

完成标准：

- 路由行为文档化且可测试

### 7. 创建邮箱

目标：

- 将底层邮箱创建动作变成平台统一资源创建。

实现：

- `POST /v1/mailboxes`
- 支持可选 `provider`
- 支持可选幂等键
- 调用 adapter 创建底层邮箱
- 使用事务写入 `mailboxes` 和 `provider_sessions`
- 记录 `usage_events`

验证条件：

- 返回的平台邮箱 ID 与底层 Provider ID 解耦
- 幂等请求不会重复创建
- Provider 创建失败时不会留下脏数据

完成标准：

- 创建邮箱链路具备事务一致性

### 8. 邮箱列表与详情

目标：

- 让开发者能管理本租户创建过的邮箱资源。

实现：

- `GET /v1/mailboxes`
- `GET /v1/mailboxes/:id`
- 支持按状态、Provider 和时间过滤
- 不返回敏感 Provider 会话信息

验证条件：

- 只能看到本租户数据
- 分页和过滤结果稳定

完成标准：

- 邮箱资源具备统一可查询模型

### 9. 同步作业基础能力

目标：

- 从 Provider 拉取收件箱数据并同步到本地库。

实现：

- 设计 `sync_jobs`
- 提供 `POST /v1/mailboxes/:id/sync`
- 使用 `@nestjs/schedule` 执行基础定时同步
- 拉取消息列表后再拉详情
- 按 `(mailboxId, providerMessageRef)` 幂等写入

验证条件：

- 手动同步后可在数据库看到消息
- 重复同步不会插入重复邮件
- 同步失败会留下作业记录

完成标准：

- 同步链路端到端可运行

### 10. 统一邮件模型

目标：

- 将不同 Provider 的邮件映射为统一平台消息对象。

实现：

- `messages` 保存索引信息
- `message_bodies` 保存正文和头信息
- 使用唯一键保证幂等

验证条件：

- 同一邮件重复同步不重复入库
- 相同 API 可返回不同 Provider 的统一字段

完成标准：

- 邮件头和正文已解耦

### 11. 邮件列表与详情 API

目标：

- 为调用方提供稳定一致的邮件读取接口。

实现：

- `GET /v1/mailboxes/:id/messages`
- `GET /v1/messages/:id`
- 默认只读本地数据库
- 可选 `sync=true` 先执行一次同步再返回

验证条件：

- 列表和详情严格按租户隔离
- 未同步时返回空列表，不报错
- `sync=true` 的失败语义稳定

完成标准：

- 调用方可仅依赖平台 API 读取邮件

### 12. 删除邮箱

目标：

- 终止邮箱后续生命周期和同步流程。

实现：

- `DELETE /v1/mailboxes/:id`
- 调用 Provider adapter 删除底层邮箱
- 软删除 `mailboxes`
- 失效化 `provider_sessions`
- 历史消息默认保留

验证条件：

- 删除后不能继续同步
- 删除失败时不能错误落状态

完成标准：

- 删除语义固定为“停止生命周期 + 保留历史”

### 13. Provider 查询接口

目标：

- 告知开发者当前有哪些可选 Provider。

实现：

- `GET /v1/providers`
- 返回 `code`, `displayName`, `status`, `capabilities`, `isDefaultCandidate`

验证条件：

- 可反映当前启用状态
- 不泄露内部 URL 和敏感实现细节

完成标准：

- 开发者可据此显式指定 Provider

### 14. 基础用量与审计

目标：

- 为后续限流、计费和排障建立最小事件基础。

实现：

- 设计 `usage_events`
- 记录创建邮箱、同步、读取邮件、删除邮箱、鉴权失败等事件

验证条件：

- 成功和失败请求都可留下可识别事件
- 不记录敏感明文数据

完成标准：

- 平台具备最小审计能力

### 15. 健康检查与就绪检查

目标：

- 提供可部署、可排障的最小系统探针。

实现：

- `GET /health`
- `GET /ready`
- `ready` 检查数据库和关键模块初始化状态

验证条件：

- 数据库不可用时 `ready` 失败
- 进程存活时 `health` 可用

完成标准：

- 可用于容器探针和部署检查

### 16. OpenAPI 与 Swagger

目标：

- 为外部开发者提供正式接入文档基础。

实现：

- 所有公开接口补齐 DTO 和 schema 注解
- 明确成功响应与错误响应
- 说明 API Key 鉴权和 `provider` 可选策略

验证条件：

- 文档字段与真实接口一致
- 仅依赖文档即可跑通核心闭环

完成标准：

- OpenAPI 可作为接入文档

### 17. 测试基线

目标：

- 避免第一阶段成为一次性演示项目。

实现：

- 单元测试覆盖 Guard、Router、幂等写入
- 集成测试覆盖创建邮箱、同步、读邮件
- Provider contract test 验证 adapter 一致性

验证条件：

- 第二个 Provider 能通过同一套 contract test
- 核心流程回归可自动发现

完成标准：

- 第一阶段关键链路均有自动化测试

## 推荐交付顺序

1. 工程骨架、配置、数据库连接
2. 租户和 API Key
3. Provider 抽象与第一个 Provider
4. 邮箱创建与查询
5. 同步链路与邮件读取
6. 第二个 Provider
7. Swagger、审计和测试完善

## 阶段验收

当且仅当满足以下条件时，Phase 1 视为完成：

1. 外部开发者只用 `X-API-Key` 和公开 API 即可完成邮箱创建、同步和邮件读取。
2. 平台至少支持两个 Provider，且 API 返回结构一致。
3. 所有资源严格按租户隔离，API Key 仅以哈希方式存储。
4. Provider 会话敏感状态已加密存储。
5. 同步具备基础幂等和失败记录。
6. Swagger 可独立指导接入。
