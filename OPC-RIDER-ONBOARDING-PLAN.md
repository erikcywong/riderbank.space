# OPC 骑手从 0 到 1 队伍分工 + AI 远程教学 + Rider Hub 融合方案

> 状态：**融合点 A 已实现（2026-12-04）** —— `rider_onboarding` 表 + dashboard「我的 7 天課程」进度卡 + guide.html 深链锚点，已 commit / push。其余阶段待后续迭代。
> OPC = One Person Company（一人公司）。核心思路：Erik 一人 + AI 角色军团，把传统 8 人团队的职能拆给 AI，人只做「信任、判断、例外」三件事。
> 日期：2026-12-04

---

## 1. 执行摘要

| 问题 | 结论 |
|---|---|
| 队伍怎么分？ | 8 个 AI 角色 + 1 个真人（Erik）。AI 做重复、可标准化、可量化的事；人做粤语信任背书、最终审批、异常仲裁、持牌机构对接。 |
| AI 怎么提效？ | 内容生成、文件 OCR、评分、FAQ、进度追踪、数据看板全部自动化；预计把每名骑手的 onboarding 人工时从 ~6h 压到 ~45min。 |
| 怎么远程教学？ | WhatsApp 为主（港人惯用、粤语、低门槛），7 天结构化课程 + /快捷指令；网站为教材库与进度中心。 |
| 能否与 Rider Hub 融合？ | **可以，且高度互补**。现有 5 个页面 + 4 张表 + Auth/DB/Storage 已覆盖 70% 基础设施；缺口只有「教学进度表」和「AI 调用层」两处。 |

---

## 2. OPC 角色分工表

| # | 角色（AI） | 职责 | 用到的现有资产 | 真人（Erik）介入点 |
|---|---|---|---|---|
| 1 | **中樞 / Nexus** | 总控编排、任务分发、状态机 | 新建 `rider_onboarding` 表 | 定义流程规则、处理异常 |
| 2 | **内容官 / Content** | FB 帖文、WhatsApp 每日教材、社群内容日历 | station.html 内容日历、guide.html | 审核语气与合规红线 |
| 3 | **接待员 / Concierge** | 入群三问、WhatsApp 快捷回复、意向分级 | station.html 7 个 /指令、apply.html | 高意向转真人语音 |
| 4 | **风控官 / Risk** | RideScore 评分、Open Banking 核验 | apply.html + credit-adapter.js + credit_checks 表 | 灰档人工复核 |
| 5 | **核验官 / Compliance** | 证件 OCR、right-to-work / share code 校验 | dashboard.html 文档上传 + rider_documents 表 | 存疑证件人工确认 |
| 6 | **教练 / Coach** | 7 天远程教学、接单策略、首单陪跑 | guide.html + earnings.html | 粤语语音/视频建立信任 |
| 7 | **运营官 / Ops** | KPI 看板、逾期提醒、转介结算 | rider_payments 表、dashboard.html | 例外决策 |
| 8 | **增长官 / Growth** | 转介裂变、社群活跃、内容再投放 | station.html 转介 £30/£50 | 社区伙伴对接 |

**分工原则**：AI 负责「可复制、可量化、7×24」；Erik 负责「信任、判断、关系」。一个真人 + 八个 AI = 一支队伍。

---

## 3. 从 0 到 1 的九阶段旅程

| 阶段 | 骑手状态 | 主责 AI | 触点 | 现有页面承接 |
|---|---|---|---|---|
| 0 认知 | 看到 FB 群 / 广告 | 内容官 | Facebook 私密群 | station.html |
| 1 咨询 | WhatsApp 提问 | 接待员 | wa.me 深链 + /指令 | station.html |
| 2 预审 | 填 RideScore | 风控官 | 2 分钟表单 | apply.html |
| 3 核证 | 上传证件 | 核验官 | 文件上传 + Open Banking | dashboard.html |
| 4 学习 | 7 天远程课 | 教练 | WhatsApp 每日推送 | **guide.html（教材）** |
| 5 选车 | 电车 vs 电摩 | 教练 + 风控 | 决策对照表 + 计算器 | guide.html + earnings.html |
| 6 成交 | 签约 + 首期 | 运营官 | Stripe Checkout | dashboard.html + plans.html |
| 7 上路 | 首单陪跑 | 教练 | 热区 / 高峰提示 | station.html 内容日历 |
| 8 留存 | 转介裂变 | 增长官 | £30 / £50 转介 | station.html |

---

## 4. WhatsApp 远程教学 SOP（7 天课程）

| 日 | 主题 | 消息形式 | 联动页面 |
|---|---|---|---|
| D0 | 欢迎 + 三步流程 + 设备清单 | 图文 + /welcome | station.html / apply.html |
| D1 | 平台注册 + 文件准备 | 清单 + /checklist | dashboard.html |
| D2 | 车种选择：电车 vs 电摩 | 决策表截图 + 真人 60 秒语音 | guide.html |
| D3 | 保险与法律（EAPC / H&R） | 要点卡 + /score | guide.html |
| D4 | 真实收入计算 | 计算器链接 + 示范 | earnings.html |
| D5 | 接单策略：热区 / 高峰 / 多平台 | 周末预告 + 图文 | station.html 内容日历 |
| D6 | 安全、报税、黑工风险 | 合规提醒 | guide.html 第 7 节 |
| D7 | 首单陪跑 + 升级路径 | 真人语音 + 转介邀请 | station.html 转介 |

**执行方式（现实约束）**：
- **Phase 1（零成本，现在可做）**：WhatsApp Business App + 快捷回复 + 广播列表（256 人上限）。教练 AI 生成每日内容，Erik 一键群发。骑手用 /指令自助触发。
- **Phase 2（需 Meta 商业验证）**：WhatsApp Cloud API + 模板消息审批 → 自动按 D0–D7 推送。已有模板清单见营运手册 3.3 节。
- **Phase 3（完全自动化）**：AI 根据骑手城市 / 平台 / 车种生成个性化教材，自动 A/B 测试话术。

---

## 5. 与 Rider Hub 融合评估

### 5.1 现有资产盘点

| 资产 | 状态 | 可复用度 |
|---|---|---|
| `station.html` 骑手空间站 | 已上线 | 高（社群 + 内容日历 + 转介） |
| `guide.html` 入行手册 | 已上线 | 高（教材主体） |
| `earnings.html` 收入计算器 | 已上线 | 高（D4 教学工具） |
| `apply.html` RideScore 预审 | 已上线 | 高（阶段 2 入口） |
| `dashboard.html` 骑手门户 | 已上线 | 高（文件 / 付款 / 进度） |
| `cloud.js` Auth + DB + Storage | 已上线 | 高（OTP 登录 + 数据落点） |
| 4 张数据表 | 已建 | 中（需加 1 张进度表） |
| Stripe | 占位 | 中（凭证未填） |
| 征信 | mock | 中（维持 mock） |

### 5.2 三个融合点（按优先级）

**融合点 A — 教学进度中心（核心，建议先做）**
- 在 `dashboard.html` 增加「我的 7 天课程」卡片：显示 D0–D7 完成状态、下一课链接、对应 WhatsApp 指令。
- 新增数据表 `rider_onboarding`：
  ```
  owner_id, application_id, day, topic, status, completed_at,
  coach_notes, next_action, created_at
  ```
- 复用 `zbInsert` / `zbSelect`，零新基础设施。

**融合点 B — 教材库联动**
- `guide.html` 各节加锚点（#decision / #platforms 已有），WhatsApp 每日消息直接深链到对应章节。
- `station.html` 内容日历升级为「课程表」，与 D0–D7 对齐。

**融合点 C — AI 调用层（需验证 SDK 能力）**
- `cloud.js` 目前只暴露 Auth / DB / Storage。WorkBuddy Cloud Service 提供免密钥大模型调用，但需在 SDK 中确认 LLM 接口。
- 若可用：加 `zbLLM(prompt)` helper → 内容官 / 教练 / 接待员可自动生成个性化教材与回复。
- 若不可用：退而求其次，用 WorkBuddy 桌面端批量生成内容，人工贴入 WhatsApp Business。

### 5.3 技术可行性与约束

| 环节 | 可行性 | 约束 / 风险 |
|---|---|---|
| 网站承载教材与进度 | ✅ 高 | 静态页已就绪 |
| OTP 登录 + 数据落点 | ✅ 高 | cloud.js 已实现 |
| AI 生成内容 | ⚠️ 中 | 需确认 WorkBuddy Cloud LLM 接口；或用桌面端生成 |
| WhatsApp 主动推送 | ⚠️ 中 | 静态站无法主动推；Phase 1 靠人工群发，Phase 2 需 Meta API + 模板审批 |
| 文件 OCR 核验 | ⚠️ 中 | 需 OCR 服务；可先用人工 + AI 辅助 |
| Stripe 收款 | ⏸ 待凭证 | publishable key + price ID 未填 |
| 征信核验 | 🟡 mock | 维持 mock，非信贷决定 |

**结论**：融合操作**可行**。Phase 1（人工群发 + 网站教材 + 门户进度）**现在就能做**，不需要任何新凭证；Phase 2/3 需要 Meta 商业验证与 AI 接口，属于增量升级。

---

## 6. 成本与效率对比（估算）

| 项目 | 传统 8 人团队 | OPC + AI |
|---|---|---|
| 年人力成本 | £200k–300k | £30k–50k（Erik + AI 订阅） |
| 每名骑手 onboarding 人工时 | ~6h | ~45min |
| 响应时间 | 工作时间内 | 7×24（AI 接待） |
| 可服务规模 | 受限于人手 | 边际成本趋近于零 |
| 信任建立 | 团队分担 | Erik 单点，但粤语真人更可信 |

> 数字为粗略估算，仅用于方向判断，非财务承诺。

---

## 7. 合规与风险

- **金融**：RideScore 维持「非信贷决定 / 非批核」；征信维持 mock；不得因 AI 介入而改变披露口径。
- **数据**：UK/EU GDPR — 教材推送需 opt-in；WhatsApp 模板需含「回复 STOP 退订」；进度数据存于骑手本人账户，可删除。
- **教学**：内容只引用公开调研区间并注明来源，不承诺收入。
- **账号**：AI 不得触碰平台登录凭证；账号共享封号风险维持现有声明。
- **责任边界**：AI 生成内容需 Erik 审核后发出；关键决策（批核、放款、争议）永远真人拍板。

---

## 8. 建议下一步（待 Erik 确认）

1. **先做融合点 A**：在 `dashboard.html` 加「我的 7 天课程」卡片 + 建 `rider_onboarding` 表。零凭证、零外部依赖。
2. **再做功课 B**：`guide.html` 锚点 + `station.html` 课程表对齐 WhatsApp D0–D7。
3. **验证 AI 接口**：确认 WorkBuddy Cloud SDK 是否暴露 LLM 调用；可用则加 `zbLLM`。
4. **Phase 1 跑通**：WhatsApp Business App + 7 天内容人工群发，观察 2 周数据。
5. **再决定 Phase 2**：是否申请 Meta 商业验证上 Cloud API。

> **2026-12-04 更新（全部执行完毕并 push）**：
> - 第 1 项 ✅：`rider_onboarding` 表（owner-only RLS）+ `dashboard.html` D0–D7 进度卡 + `guide.html` 六个深链锚点 + `cloud.js` 的 `zbUpdate`。
> - 第 2 项 ✅：`station.html` 新增「新騎手 7 天入行課程」表，与 dashboard D0–D7 逐课对齐（教材深链 + WhatsApp 教练捷径），周节奏保留。
> - 第 3 项 ✅：验证 WorkBuddy Cloud LLM 接口可用（模型目录含免费 `hy4flash-free`，x0.00 credits）；`cloud.js` 加 `zbModels()` / `zbLLM()`（stream、AbortController、必带 system message）；`dashboard.html` 加「AI 教練」卡——按城市/平台/车种/语言生成 WhatsApp 教材草稿，仅登录后可用（防 keyless 通道被公开滥用），前端限 8 次/会话，system prompt 内嵌合规红线（不承诺收入/不保证批核/只引公开规则）。
> - 第 4 项 ✅（工具就绪，待人工执行）：`whatsapp-kit.html` —— D0–D7 预写双语群发文案，一键复制 / wa.me 预填深链，含 opt-in、STOP 退订、256 人广播上限提示。Erik 用 WhatsApp Business App 人工群发即可跑 Phase 1，无需任何凭证。
> - 第 5 项 ⏸（待数据决策）：是否上 Meta Cloud API。判断标准见下。

## 9. Phase 2 决策标准（Meta Cloud API）

跑 Phase 1 两周后，用以下任一条件触发升级；否则维持人工：
- **量**：同时在跟踪的新骑手 > 256 人（广播名单上限）或每周群发耗时 > 3 小时。
- **质**：回复率 > 40% 且 D0–D7 完成率 > 50%，证明课程有效、值得自动化。
- **成本**：AI 教练草稿被采用率 > 60%，个性化内容确有转化价值。
- **合规前提**：已办 Meta 商业验证（Business Verification）+ WhatsApp 模板消息审批；每条模板含「回复 STOP 退订」。

未满足前不上 Cloud API——避免为未验证的流程付工程与审批成本。
