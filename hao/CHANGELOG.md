# 豪API 二次开发记录

本仓库基于开源项目 [Wei-Shaw/sub2api](https://github.com/Wei-Shaw/sub2api)（LGPL-3.0）做二次开发，
主要改页面设计和部分功能体验，不改与上游服务商交互的方式。每一步改动都单独提交，并在这里记一笔。

| 步骤 | 内容 | 涉及文件 |
| --- | --- | --- |
| 0 | 导入原始源码，上游版本 3e37083 | 全部 |
| 1 | 品牌：“墨镜豪”标志、默认图标和网页标题改为豪API；放入四个页面的设计稿 | `frontend/public/logo.svg`、`frontend/index.html`、`hao/` |
| 2 | 首页：按设计稿 v5 换成豪API 首页，中英文文案齐全 | `frontend/src/components/hao/HaoLanding.vue`、`frontend/src/views/HomeView.vue`、`frontend/src/i18n/locales/*/hao.ts` |
| 3 | 登录页：左右分栏、墨镜互动、浮动标签表单；所有登录类页面统一新外观 | `frontend/src/components/layout/AuthLayout.vue`、`frontend/src/views/auth/LoginView.vue`、`frontend/src/components/hao/HaoMark.vue`、`frontend/src/composables/useHaoAuthStage.ts` |

## 部署提示

- 站点名称、副标题、Logo 可以在管理后台“系统设置”里改。建议把站点名称设为 **豪API**。
- 后台没有上传 Logo 时，会用 `frontend/public/logo.svg`，也就是“墨镜豪”标志。

## 首页说明（步骤 2）

- 只替换了“默认首页”。后台“系统设置”里填了自定义首页内容（网址或 HTML），或开了简洁首页，仍按原来的方式显示。
- 首页固定浅色，不跟随深色模式。
- 主按钮：已登录显示“进入控制台”；未登录时，后台开放注册就去注册页，否则去登录页。
- 后台填了文档链接才显示“文档”和“查看文档”；没填时首屏第二个按钮变成“了解更多”，滚到功能区。
- 后台开了模型广场，导航栏会显示入口。
- 站点名称和 Logo 跟后台设置走；首屏大图标固定用墨镜豪动画。
- 首页文案在 `frontend/src/i18n/locales/zh/hao.ts`（中文）和 `en/hao.ts`（英文），改字只改这两个文件。
- 不再从 Google 加载字体，国内访问更快。

## 登录页说明（步骤 3）

- AuthLayout 改成左右分栏：左边大图标、浮动的模型名、问候语和轮换口号；右边是表单。窄屏（手机）只显示右边，顶部带小图标。
- AuthLayout 是登录、注册、找回密码、重置密码、第三方登录回调等页面共用的，这些页面会一起换成新外观。输入框和按钮的样式在 AuthLayout 里统一调整，没有逐页改。
- 登录表单：浮动标签；密码框右边是墨镜按钮。输入密码时左侧图标的墨镜变暗，点“显示密码”墨镜推上去，登录成功墨镜闪一下；校验没过或登录失败，表单左右抖一下。
- 原有功能全部保留：图形验证码（Turnstile / 腾讯 / 阿里云）、登录协议、通行密钥、GitHub / Google / LinuxDo / 钉钉 / 微信 / OIDC 登录、两步验证弹窗、找回密码入口、后端模式。
- “立即开豪”注册入口挪到了标题下面，只在后台开放注册时显示。
- 支持深色模式：系统或用户切到深色时，登录类页面也是深色。
- 登录类页面文案在 `hao.auth.*`（同样在 `i18n/locales/*/hao.ts`）。

## 目录说明

- `hao/brand/`：标志源文件（深色底图标、黑白字形、预览图）。
- `hao/design/`：四个页面的可交互设计稿，直接用浏览器打开即可：首页、登录、注册、用户首页。
- `hao/CHANGELOG.md`：本文件，每次改动的说明。
