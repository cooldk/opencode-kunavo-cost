# 在 OpenCode 终端里核算长上下文费用

同一个会话的两次请求即使合计超过长上下文门槛，也可能都按基础价格计费。这个插件在终端内逐步计算费用，分开显示新输入、缓存读写和输出，并允许你换一个模型的价目表试算。

[在浏览器比较三个请求](https://cooldk.github.io/kunavo-examples/opencode/cache/?lang=zh) · [English](README.md) · [本地价目表](rates.js)

## 先试算一次

保留 172,000 个新输入和 100,000 个缓存读取。在此基础上额外读一个缓存 token，再试试用一个缓存 token 替换一个新输入。两次调整的输入总量不同，可能落在两个价格档。浏览器里的演示读取模拟计数并支持导出 CSV，使用插件 v0.1.0 的同一套算法和价目。可在[实验目录](https://github.com/cooldk/kunavo-examples/tree/1038d873ce3416652116e73e2793244d7ed8fefb/docs/opencode/cache)复核。

[对照两次请求的费用变化](agent-plugins/opencode-cost-delta/README.md)。这个独立示例将差额分为用量变化与整次跨档调价两部分。用 Node.js 22 或更高版本在本地运行，不用安装插件或填写密钥。

## 能试算，就能在新会话里调用吗？

试算使用旧会话的 token 数和本地价格。2026 年 12 月 28 日核对时，23 份本地价目中有 22 份与[公开聊天目录](https://kunavo.com/pricing.json)一致，包括输入、输出、缓存、长上下文价格和 token 限制。多出的一份是 [GPT-6 Luna](https://kunavo.com/models/gpt-6-luna)，当时已暂停供应。v0.1.0 保留这份价目供历史比较。新会话选模型前，请先查当前目录。

钱包有余额，密钥也可能因为限额为零而无法消费。充值前可以先看[零限额示例](https://cooldk.github.io/kunavo-examples/balance/?lang=zh&example=paused#claudebar)。单步请求如何计入缓存读取，可参考 Kunavo 在 [OSSDrop 发布的英文教程](https://ossdrop.com/blog/opencode-cache-read-cost-estimate)。

## 安装

已在 macOS ARM64 的 OpenCode 2.6.7 终端上验证。OpenCode 提供插件运行环境。查看已有会话无需 API 密钥。

1. 检查源码后，在支持 POSIX 语法的终端运行以下命令。

   ```sh
   git clone --branch v0.1.0 --depth 1 https://github.com/cooldk/opencode-kunavo-cost.git \
     "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/opencode-kunavo-cost"
   ```

2. 在全局配置目录的 `cli.json` 中加入相对路径。默认目录是 `~/.config/opencode`。如果文件已经存在，保留原来的设置和插件。

   ```json
   {
     "plugins": ["./opencode-kunavo-cost"]
   }
   ```

3. 重启终端界面，打开一个已有会话。等启动结束后在命令面板搜索 Kunavo，确认命令存在再使用。未识别的斜杠命令可能作为提示发送给模型并产生费用。

要卸载，先移除配置中的插件路径，重启后再删除克隆目录。

## GoModel 调用成功，为什么统计是零步？

从当前仓库运行 `node examples/gomodel/compare.js`，可在本地对照[两版 CLI 的样例记录](examples/gomodel/)。短别名和完整型号的服务商 ID 都是 `gomodel`。插件跳过这两次调用，不能由此判断服务免费。请先[核对网关前缀和上游型号](https://kunavo.com/zh/docs/integrations/gomodel?utm_source=github.com&utm_medium=referral&utm_campaign=oc_gm_compare_1839&utm_content=zh)，再决定是否按单一型号试算。

## 使用

- `/kunavo-cost` 读取当前会话中已加载的助手消息。只统计服务商 ID 为 `kunavo` 且模型 ID 与目录完全相同的步骤。自定义别名会跳过。
- `/kunavo-quote` 可从 23 个聊天模型中选择一个，把当前会话的用量按该模型的价格重算。其他服务商的用量也可以试算，不会切换实际模型。

插件只在执行命令时读取当前界面已加载的用量数据，不读取提示正文、工具参数、密钥或环境变量，不联网、不写文件、不调用模型。

## 看懂结果

以 GPT-6 Sol 为例，单次输入包括新输入和缓存读写。恰好 272,000 个输入 token 时使用基础价，多 1 个就对整次请求使用高档价。含 100,000 个缓存读取、172,001 个新输入和 2,000 个生成 token 时，估算为 0.3032016 美元。生成量包含推理。各个计费类别按一亿分之一美元向上取整。

内置价格取自 2026 年 12 月 23 日的[公开目录](https://kunavo.com/pricing.json)。缓存写入按标准时长估算。换模型试算会沿用原来的 token 数和缓存命中情况。实际分词、缓存时长、折扣或价格更新都可能影响账单。失败、重试、用量缺失、超过目标上下文限制等情况会列为跳过。未加载的历史、压缩、后台标题请求和其他会话不计入。

在项目目录运行 `node demo.js` 即可离线查看两个请求跨过计价门槛的例子。运行 `node --test tests/*.test.js` 可执行测试。建议使用 Node.js 22 或更高版本。

本项目由 Kunavo 运营方维护，使用 Codex 协助开发。插件采用 MIT 许可，使用 Kunavo 进行实际模型调用需要付费。[中文接入指南](https://kunavo.com/zh/docs/integrations/opencode?utm_source=github&utm_medium=referral&utm_campaign=oc_cost_2044)带有推广来源参数，插件不会自动打开该链接。
