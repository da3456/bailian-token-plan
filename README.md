# 百炼 Token Plan 用量

在 DSH 侧边栏底部、设置（Settings）旁显示阿里云百炼 Token Plan 的用量环。点开后可以看到本月用量、波形进度条、额度重置时间、最后更新时间，以及打开百炼控制台的入口。

## 安装

仓库根目录就是包根目录，按提交 SHA 安装即可：

```text
git+https://github.com/da3456/bailian-token-plan.git#<提交 SHA>
```

在 Plugins 里移除旧版（插件行 `bailian-token-plan`，包括此前安装的 `@local/bailian-token-plan`），再把上面的地址交给 `plugin_manager` 的 `install_bundle`（或 Plugins 页的添加插件）安装。当前包名为 `@da3456/bailian-token-plan`，`package.json` 里的 `engines.dsh` 要求 `^0.4.0-alpha.1`（已在 0.4.0-alpha.1 验证）；DSH 版本不匹配时会拒绝加载而不是静默出错。

## 前提

1. 已安装阿里云 CLI（`aliyun`），并带有 `bl` 扩展。
2. 已登录：

   ```bash
   aliyun bl auth login
   ```

3. 确认命令可用：

   ```bash
   aliyun bl usage token-plan --output json
   ```

如果 `aliyun` 不在 `PATH` 中，可以设置环境变量 `ALIYUN_CLI` 为可执行文件的绝对路径，例如：

```powershell
$env:ALIYUN_CLI = 'D:\application\AliyunCLI\aliyun.exe'
```

如果 `aliyun bl` 报 `invalid managed bl path ...\.aliyun\bl\bin`，确认该目录下的 `bl.exe` 存在即可；插件会在未设置 `ALIBABA_CLOUD_BL_EXEC_PATH` 时，自动用阿里云 CLI 官方支持的这个环境变量指向该托管可执行文件，不需要你手动配置。

## 显示内容

- 宽侧栏：24×24 圆环 + `Model Studio 94.3%`。
- 圆环：**灰色表示已使用、天蓝色表示剩余**（`#0A7AFF`），灰环用主题浅灰，和卡片里的轨道同色。
- 点击后：标题行显示主窗口（月度）百分比；下面是波形进度条——**波形长度 ÷ (波形 + 灰轨) = 已使用比例**，蓝点固定在行尾表示终点。
- 详情卡内还有：`Refresh`（同行右侧显示最后更新时间）、`打开百炼控制台`、额度重置时间与剩余天数。
- **不做定时轮询**：启动时拉一次，之后每完成一轮对话（`conversation.chat.turnTail` 挂载）拉一次，两次之间至少间隔 45 秒；卡片内可手动刷新。

## 数据与隐私

- 只调用本机 CLI：`aliyun bl usage token-plan --output json --quiet --timeout 30 --biz-from dsh-bailian-token-plan`。
- 不读取、不保存 AK/SK、OAuth token 或 `~/.bailian/config.json`。
- 浏览器只收到百分比和时间戳；CLI 登录状态由阿里云 CLI 自己维护。
- 查询结果在 Host 侧缓存 45 秒；手动刷新最少间隔 20 秒。

## 限制

- CLI 只返回**配额重置时间**，不返回账单订阅到期日、自动续费或发票信息。需要账单到期日时，请以百炼控制台为准；阶段 2 可以再接 BSS/订阅接口。
- 使用当前 `aliyun` 活动 profile 对应的账号（当前为 `cn-beijing` / `domestic`）。
- 仅供 owner 自己打开的 Web GUI 使用；远程配对页面会被拒绝。
- 安装或更新 Client 半后需要刷新页面；当前未运行 `pnpm run dev:web` 时不会自动热更新。

## 卸载

在 Plugins 中禁用或移除 `bailian-token-plan`。不需要手动修改 profile 的 `package.json` 或 `cordis.patch.yml`。
