# IslandTodo：Xcode 工程搭建操作指南

> 配套文档：`design/docs/灵动岛待办事项应用-详细设计文档.md` 第 3 章
> 使用场景：代码在 Windows 上通过 AI Agent 编写，本指南中的步骤**必须在 macOS + Xcode 上手动操作**（新建 Target、勾选 Capability 等无法通过纯文本编辑完成，也不应该靠手改 `project.pbxproj` 来做，风险太高）。
> 前置条件：macOS 已安装 Xcode 26.5（或匹配版本），Xcode 已登录可用的 Apple ID，本仓库已 `git pull` 到最新。

---

## 0. 当前工程现状核对

从 `project.pbxproj` 读取到的关键配置（操作前先确认与此一致，避免版本不一致导致的困惑）：

| 配置项 | 当前值 |
| --- | --- |
| Bundle Identifier | `com.jrk.IslandTodo` |
| 部署目标 | `IPHONEOS_DEPLOYMENT_TARGET = 26.0` |
| Swift 版本 | `5.0` |
| Info.plist 模式 | **自动生成**（`GENERATE_INFOPLIST_FILE = YES`），工程里**没有实体 `Info.plist` 文件**，所有 key 需要在 Xcode 的 **Target > Info** 标签页里通过 GUI 添加，不能靠改文件 |
| Target 数量 | 目前只有 1 个 App Target（`IslandTodo`），尚无 Widget Extension、尚无 SPM 包依赖 |

> 当前进度：设计与原型阶段，`IslandTodoKit` 包骨架与主 App 业务代码尚未创建（此前的探索性实现已回退），下面步骤 1 的本地包需要等设计/原型确认后、正式开始编码时再由 Windows 侧重新搭建并引入。

---

## 1. 引入本地 SPM 包 `IslandTodoKit`

1. 打开 `IslandTodo.xcodeproj`。
2. 顶部菜单 **File → Add Package Dependencies...**
3. 弹窗左下角点 **Add Local...**（不是搜索框，那是给远程包用的）。
4. 选择仓库根目录下的 `IslandTodoKit` 文件夹 → **Add Package**。
5. 会弹出选择 Target 的对话框，勾选 **IslandTodo**（主 App）→ **Add Package**。
6. 验证：在 `ContentView.swift` 顶部临时加一行 `import IslandTodoKit`，编译（⌘B）应能通过，说明包已正确接入。确认无误后可以删掉这行临时 import（除非你已经开始用到里面的常量）。

> 之后如果要往 `IslandTodoKit` 加新文件（Models、Snapshot、Intents 等），直接在 Windows 侧把 `.swift` 文件放进 `IslandTodoKit/Sources/IslandTodoKit/对应子目录/` 即可，**不需要**在 Xcode 里做任何额外操作，SwiftPM 会自动识别目录下的所有源文件。

---

## 2. 新建 Widget Extension Target

1. 顶部菜单 **File → New → Target...**
2. 平台选 **iOS**，模板选 **Widget Extension**（在 Application Extension 分类下）。
3. Product Name 填 `IslandTodoWidget`（保持与设计文档一致，Bundle ID 会自动变成 `com.jrk.IslandTodo.IslandTodoWidget`）。
4. 模板选项：
   - **Include Live Activity**：如果 Xcode 26 的模板里出现这个勾选框，**勾上**，会自动生成一份 Live Activity 起始代码，之后按详细设计文档 §8、§10.2 的结构重命名/改写即可；如果模板没有这个选项，跳过，后面手动补 `ActivityConfiguration` 代码。
   - **Include Configuration App Intent**：**不勾选**（这个是给用户自定义桌面 Widget 参数用的配置面板，本项目不需要）。
5. 点 **Finish**。Xcode 会弹出 "Activate 'IslandTodoWidget' scheme?"，选 **Activate**。
6. 新 Target 会带一批模板示例文件（如 `IslandTodoWidget.swift`、`IslandTodoWidgetBundle.swift` 等）。建议：
   - 先能编译跑通模板自带的示例，确认 Target 本身没问题；
   - 再按详细设计文档 §3.1 的目录结构（`TodoWidgetBundle.swift` / `LiveActivity/` / `Widgets/` / `Shared/`）重新组织，删掉模板里不需要的示例代码。
7. 给 `IslandTodoWidget` Target 也接入 `IslandTodoKit`：选中该 Target → **General** 标签 → **Frameworks, Libraries, and Embedded Content** → 点 **+** → 选择 `IslandTodoKit` → Add。

> Widget Extension Target 创建后，它的源码目录默认也是 Xcode 16 风格的同步组，后续在 Windows 侧往这个目录加 `.swift` 文件同样会被自动纳入 Target，不需要再回 Xcode 手工加引用。

---

## 3. 配置 App Groups（两个 Target 都要配，且必须是同一个 Group ID）

### 3.1 主 App Target

1. 选中 `IslandTodo` Target → **Signing & Capabilities** 标签。
2. 点左上角 **+ Capability** → 双击 **App Groups**。
3. 面板里点 **+** 新建一个 Group，填：`group.com.jrk.IslandTodo` → 回车确认，并勾选它。

### 3.2 Widget Extension Target

1. 选中 `IslandTodoWidget` Target → **Signing & Capabilities**。
2. 同样 **+ Capability → App Groups**。
3. **注意：这里不要再新建一个 Group**，而是直接**勾选**刚才在主 App 里创建好的 `group.com.jrk.IslandTodo`（下拉列表里应该能看到）。两个 Target 的 Group ID 必须完全一致，否则共享容器读不到数据。

### 3.3 关于 entitlements 文件

- 不需要手工新建 `.entitlements` 文件。上面两步操作完成后，Xcode 会自动为每个 Target 生成对应的 `IslandTodo.entitlements` / `IslandTodoWidget.entitlements` 文件，并自动把 `CODE_SIGN_ENTITLEMENTS` 构建设置指向它，内容大致是：

```xml
<key>com.apple.security.application-groups</key>
<array>
    <string>group.com.jrk.IslandTodo</string>
</array>
```

- 如果 "Automatically manage signing" 是勾选状态，Xcode 会同时去 Apple Developer 后台自动创建/关联对应的 App ID 与 App Group；如果这一步报红色错误（通常是权限或账号问题），检查：
  - Xcode → Settings → Accounts 里登录的 Apple ID 是否正确；
  - 该 Apple ID 所属 Team 是否有权限创建 App Group（免费个人账号一般也可以创建 App Group 用于本机真机调试，但如果报错，优先换成付费 Apple Developer Program 账号排查）。

---

## 4. 开启 Live Activity 支持（Info 配置）

因为本工程 Info.plist 是自动生成的，新增 key 走 **Target > Info** 标签页，不要去找实体 plist 文件。

1. 选中 `IslandTodo` Target → **Info** 标签。
2. 找到 **Custom iOS Target Properties** 区域，点 **+**：
   - Key: `NSSupportsLiveActivities`，Type: `Boolean`，Value: `YES`。
3.（可选，暂不建议开）如需高频更新，再加一条：
   - Key: `NSSupportsLiveActivitiesFrequentUpdates`，Type: `Boolean`，Value: `YES`。
   - 按详细设计文档 §17 与需求文档 §5.4 的说明，先不开，等真机验证节流表现后再决定。

---

## 5. 配置 URL Scheme（深链 `islandtodo://`）

1. 选中 `IslandTodo` Target → **Info** 标签 → 找到 **URL Types** 区域（如果没有就点区域标题旁的 **+** 新增一组）。
2. 点 **+** 新增一项：
   - Identifier: `com.jrk.IslandTodo`
   - URL Schemes: `islandtodo`
   - Role: `Editor`

验证：装到真机/模拟器后，在 Safari 地址栏输入 `islandtodo://home` 回车，能拉起 App 即算配置成功（此时深链路由代码可能还没写，能拉起 App 但不跳转到具体页面是正常的，先验证 Scheme 注册生效）。

---

## 6. 配置后台模式与后台任务标识（P3 阶段需要，P0/P1 可以先跳过）

1. 选中 `IslandTodo` Target → **Signing & Capabilities** → **+ Capability** → **Background Modes**。
2. 勾选 **Background fetch** 和 **Background processing**。
3. 回到 **Info** 标签 → **Custom iOS Target Properties** → **+**：
   - Key: `BGTaskSchedulerPermittedIdentifiers`，Type: `Array`，添加一个 Item（String）：`com.jrk.IslandTodo.refresh`（需要与 `AppConstants.bgRefreshTaskID` 保持完全一致）。

---

## 7. 通知权限（P4 阶段，本地提醒功能时再做）

本地通知（`UNUserNotificationCenter.requestAuthorization`）**不需要**提前在 Info.plist 声明使用说明字符串，运行时调用 API 弹系统权限框即可，不属于本节需要提前配置的项，先记录，写 `NotificationService` 时再处理。

---

## 8. 每步完成后的验证清单

| 完成的步骤 | 如何验证 |
| --- | --- |
| 引入 `IslandTodoKit` | 主 App 里 `import IslandTodoKit` 能编译通过 |
| 新建 Widget Extension | Scheme 切换器里能看到 `IslandTodoWidget`，独立编译不报错 |
| App Groups（两个 Target） | 各自的 `.entitlements` 文件里能看到同一个 `group.com.jrk.IslandTodo`；真机安装后 `FileManager.default.containerURL(forSecurityApplicationGroupIdentifier:)` 返回非 nil |
| Live Activity 支持 | 目标 Target 的 `Info` 里能看到 `NSSupportsLiveActivities = YES` |
| URL Scheme | Safari 输入 `islandtodo://home` 能拉起 App |
| 后台模式/任务标识 | `Signing & Capabilities` 里能看到 Background Modes 勾选；`BGTaskScheduler.shared.register(...)` 运行时不报"未注册标识符"错误 |

---

## 9. 常见坑

- **两个 Target 的 App Group ID 不一致**：最常见的错误，共享容器会各自读到空数据，表现为"灵动岛/Widget 永远显示空状态"。
- **Widget Extension 部署目标与主 App 不一致**：新建 Target 时注意 Deployment Target 也设成 `26.0`，避免出现"主 App 能跑，Widget 编译报版本不支持 API"的问题。
- **忘记给 Widget Extension Target 也加 `IslandTodoKit` 依赖**：只加了主 App 会导致 Widget Extension 里 `import IslandTodoKit` 报找不到模块。
- **模拟器上灵动岛/Live Activity 表现不可信**：详细设计文档已多次强调，Live Activity/灵动岛相关功能必须用 iPhone 14 Pro 及以上真机验证，模拟器上即便编译通过，展示效果也不代表真机效果。
- **本指南所有步骤都在 macOS 完成后，记得把新增的 Target/Capability 相关的 `project.pbxproj` 改动、新增的 `.entitlements` 文件一并 commit 并 push 回仓库**，这样 Windows 侧下次同步代码时目录结构才是最新的。
