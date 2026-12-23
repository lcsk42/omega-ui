# Omega UI

Omega 生态的前端管理控制台，基于 React 19 + TypeScript + Vite 构建，对接
`omega-service` 微服务（`omega-authorization-service`、`omega-gateway-service`、
`omega-admin-service`、`omega-cs-service`、`omega-file-service`）。

## 技术栈

- React 19 + TypeScript 6 + Vite 8（启用 React Compiler）
- React Router 8（路由级代码分割）
- TanStack Query 5（服务端状态管理）
- Axios（统一请求封装）
- React Hook Form + Zod（表单与校验）
- Zustand（认证、主题、Toast 状态）
- Tailwind CSS 4 + shadcn（base-nova 风格，基于 `@base-ui/react`）
- Lucide React 图标

## 环境要求

- Node.js >= 20（推荐 22）
- pnpm 12+
- Nginx（本地开发反向代理，Homebrew 可通过 `brew install nginx` 安装）
- 已启动的后端依赖：Nacos、MySQL、Redis，以及下列 omega-service 应用
  - `omega-authorization-service`：默认 `http://localhost:8080`
  - `omega-gateway-service`：默认 `http://localhost:18080`
  - `omega-admin-service`、`omega-cs-service`、`omega-file-service`（注册到 Nacos 即可）

## 快速开始

前后端均以本地开发模式运行。前端统一使用 `/omega-ui/` 前缀（Vite `base` 与 React Router
`basename` 均为 `/omega-ui`），以避免覆盖 80 端口已有的 Nginx `localhost` 配置：

```bash
# 终端 1：启动 Vite dev server（127.0.0.1:5173，base 为 /omega-ui/）
pnpm install
pnpm dev

# 终端 2：接入本机 Homebrew Nginx（主配置已 include servers/*.conf）
ln -sf "$(pwd)/nginx.local.conf" /opt/homebrew/etc/nginx/servers/omega.local.conf
nginx -t && nginx -s reload
```

可访问以下入口（请使用 `localhost` 而非 `127.0.0.1`，以匹配 OAuth2 注册的回调地址）：

- <http://localhost/omega-ui/>：80 端口入口。现有 `localhost.conf` 的 `/`、`/api-11/`、
  `/downloads`、`/email` 等配置保持不变，仅追加 Omega UI 及其 API/OAuth 转发规则。
- <http://localhost:3000/omega-ui/>：3000 端口开发入口（`nginx.local.conf`）；
  访问 `http://localhost:3000/` 会自动 302 跳转到 `/omega-ui/`。

如果本机 Nginx 主配置未包含 `servers/*.conf`，可按 `nginx.local.conf` 顶部说明把其中的
`map` 与 `server` 块放入 `http {}` 配置中，并将 80 端口所需的 `location` 追加到对应的
`localhost` server 块。

- Vite 仅监听 `127.0.0.1:5173`，不再直接对外提供 `3000` 端口，也不再内置代理。
- Nginx 将 OAuth2/OIDC 端点与授权服务登录页统一转发到 `8080`，浏览器侧始终同源；
  授权服务的自定义登录页路径为 `/auth/login`（避免与前端 SPA 的 `/login` 冲突）。
- `omega-authorization-service` 中 `omega-web` 公共客户端默认注册了重定向地址
  `http://localhost/omega-ui/callback`、`http://localhost:3000/omega-ui/callback`
  与登出后跳转地址 `http://localhost/omega-ui/`、`http://localhost:3000/omega-ui/`。
- 如果数据库中的 `oauth2_registered_client` 已存在旧的 `omega-web` 记录，授权服务启动时
  会把配置中新增的 redirect URI / post logout URI 合并进去，保留已有值。
- 修改 `omega-authorization-service` 的登录页路径或客户端回调地址后，需要重启该服务使其生效。

## 环境变量

复制 `.env.example` 为 `.env` 并按需修改（`.env` 已被 git 忽略，未配置时使用代码内置默认值）。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | 网关 API 基础路径 |
| `VITE_OAUTH_CLIENT_ID` | `omega-web` | OAuth2 公共客户端 ID |
| `VITE_OAUTH_REDIRECT_URI` | `${window.location.origin}/omega-ui/callback` | 授权回调地址；留空时按当前 origin + `/omega-ui/` 自动生成 |
| `VITE_OAUTH_SCOPE` | `openid profile email read write` | 申请的授权范围 |
| `VITE_OAUTH_AUTHORIZE_URL` | `/oauth2/authorize` | 授权端点 |
| `VITE_OAUTH_TOKEN_URL` | `/oauth2/token` | Token 端点 |
| `VITE_OAUTH_LOGOUT_URL` | `/connect/logout` | OIDC 登出端点 |

本地开发由 Nginx 统一转发。80 端口配置位于现有 `localhost.conf`（保留原有 `/` 等规则，
仅追加 Omega UI 相关 location），3000 端口配置位于 `nginx.local.conf`：

| 浏览器请求路径 | 转发目标 | 说明 |
| --- | --- | --- |
| `/omega-ui/**` | `http://127.0.0.1:5173` | 前端入口（Vite `base: '/omega-ui/'`，含 SPA 路由、静态资源、HMR WebSocket）；3000 端口的 `/` 会 302 到 `/omega-ui/`，80 端口的 `/` 保持现有站点 |
| `/api/**` | `http://127.0.0.1:18080/` | 移除 `/api` 前缀后转发到网关；网关按 `/omega-admin-service/**`、`/omega-cs-service/**`、`/omega-file-service/**` 等服务名前缀路由到具体服务 |
| `/oauth2/**`、`/connect/**`、`/userinfo`、`/.well-known/**` | `http://127.0.0.1:8080` | 授权服务 OAuth2/OIDC 端点 |
| `/auth/**` | `http://127.0.0.1:8080` | 授权服务自定义登录页与登录表单提交（`/auth/login`） |

- 代理保留原始 `Host`（`localhost` 或 `localhost:3000`）并转发 `X-Forwarded-*`，使授权服务
  返回的重定向地址仍指向前端入口，浏览器侧保持同源，无需 CORS。
- 两个入口的 `redirect_uri` 均由前端按当前 origin + `/omega-ui/` 生成，后端已同时注册。
- 上传接口在 `/api/` location 中放宽了 `client_max_body_size` 并关闭请求缓冲。
- 调整后端端口或转发规则后执行 `nginx -t && nginx -s reload`。

## 认证流程

采用 OAuth2 Authorization Code + PKCE（S256）流程：

1. `/omega-ui/login` 点击登录，生成 `code_verifier` / `state` 并跳转 `/oauth2/authorize`。
2. 授权服务跳转到 `/auth/login`（经 Nginx 转发到 `omega-authorization-service`）
   完成登录（后端表单登录，使用 admin 服务校验账号密码）。
3. 授权服务回调 `/omega-ui/callback?code=...&state=...`，前端校验 `state` 后在 `/oauth2/token`
   换取 Token（access_token / refresh_token / id_token）。
4. 会话保存在 `sessionStorage`（关闭标签页即失效），请求自动携带
   `Authorization: Bearer <access_token>`。
5. 访问令牌过期时（401）使用 refresh_token 单飞刷新并重放原请求；刷新失败则清理会话并跳转登录页。
6. 退出登录调用 OIDC RP-Initiated Logout（`/connect/logout`）并清理本地状态。

## 功能页面

下表为 React Router 内部路由，浏览器实际地址需加 `/omega-ui` 前缀（例如 `/omega-ui/login`、
`/omega-ui/system/user`）：

| 路由 | 说明 |
| --- | --- |
| `/login` | 统一认证登录入口 |
| `/register` | 账号注册（公开接口 `/omega-admin-service/user/register`） |
| `/callback` | OAuth2 授权码回调处理 |
| `/dashboard` | 工作台：当前用户信息、角色与权限概览 |
| `/profile` | 个人中心：修改资料与密码 |
| `/system/user` | 用户管理：分页筛选、增删改、启禁用、重置密码、分配角色 |
| `/system/role` | 角色管理：增删改、绑定菜单/权限/数据范围组织 |
| `/system/permission` | 权限管理：增删改、关联菜单与接口信息 |
| `/system/menu` | 菜单管理：树形展示与增删改 |
| `/system/org` | 组织管理：组织树与增删改 |
| `/cs/config` | 客服配置：接入规则、超时安抚与会话关闭策略 |
| `/cs/record` | 留言记录列表 |
| `/file` | 文件管理：上传、按 ID/批次查询、预签名下载、删除 |

侧边栏的「系统管理」分组由 `/omega-admin-service/user/me/menu-tree` 动态生成，
「客服与文件」分组为前端静态导航。

## 脚本

```bash
pnpm dev          # 启动 Vite 开发服务器（127.0.0.1:5173，base 为 /omega-ui/）
pnpm build        # 类型检查 + 生产构建（dist/）
pnpm typecheck    # 仅 TypeScript 类型检查
pnpm lint         # ESLint 检查
pnpm preview      # 预览生产构建
```

## 生产部署

`pnpm build` 产物位于 `dist/`，构建产物中的资源路径已带 `/omega-ui/` 前缀
（`dist/index.html` 引用 `/omega-ui/assets/...`）。生产环境建议将 `dist/` 内容部署到
`/usr/share/nginx/html/omega-ui/`，通过反向代理将前端与 API/OAuth2 端点部署在同一域名下，例如：

```nginx
server {
    listen 80;
    server_name omega.example.com;

    # 将 dist/ 中的所有文件拷贝到 /usr/share/nginx/html/omega-ui/ 下
    location = /omega-ui {
        return 301 /omega-ui/;
    }

    # SPA history fallback（Vite base 为 /omega-ui/）
    location /omega-ui/ {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /omega-ui/index.html;
    }

    # 网关
    location /api/ {
        proxy_pass http://omega-gateway:18080/;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 授权服务 OAuth2/OIDC 端点与登录页（/auth/login）
    location ~ ^/(oauth2|connect|userinfo|\.well-known|auth)(/|$) {
        proxy_pass http://omega-authorization:8080;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

生产环境需同步调整后端 `OAUTH2_ISSUER`、`OAUTH2_JWK_SET_URI`、
`framework.oauth2.web-client.redirect-uris`（例如 `https://omega.example.com/omega-ui/callback`）、
`post-logout-redirect-uris`（例如 `https://omega.example.com/omega-ui/`）等配置。
前端 `VITE_OAUTH_REDIRECT_URI` 未设置时会自动按当前 origin + `/omega-ui/` 生成；
如需覆盖可配置 `VITE_OAUTH_REDIRECT_URI`、`VITE_OAUTH_AUTHORIZE_URL`、`VITE_OAUTH_TOKEN_URL`、
`VITE_OAUTH_LOGOUT_URL`。

## 目录结构

```
nginx.local.conf        # 本地开发 Nginx 反向代理配置
src/
├── api/                # 接口模块（admin/cs/auth）
├── components/         # 通用组件与 shadcn ui 组件
├── config/             # 环境变量配置
├── layouts/            # 认证布局与后台主布局
├── lib/                # http 客户端、OAuth2 PKCE、JWT 解析、校验等
├── pages/              # 页面（auth/dashboard/profile/system/cs/file）
├── routes/             # 路由与登录守卫
├── stores/             # zustand 状态（auth/theme/toast）
└── types/              # 与 omega-service 对齐的接口类型
```

## 约定

- 后端统一响应结构为 `Result<T>`：`code` 为空（且 `succeed !== false`）表示成功，
  `data` 为业务数据；分页响应为 `PageResult<T>`（`current/size/total/records`）。
- 后端 `BaseEnum` 枚举按 `value` 序列化（如性别 `M/F/O/U`、数据范围 `ALL/CUSTOM/...`），
  前端表单与展示均使用对应 value。
- 新增接口请先在 `src/types/api.ts` 对齐模型，再在 `src/api/` 中封装，
  页面通过 TanStack Query 调用并统一使用 `toast` 提示错误。

## 状态管理约定

- **服务端状态**统一使用 TanStack Query，查询 key 集中在 `src/lib/query-keys.ts`，
  不要在各页面直接拼写字符串 key；mutation 成功后通过对应的 `queryKeys.*.all`
  前缀失效缓存。
- **列表页的分页与筛选条件**通过 `useListSearchParams`（`src/hooks/`）同步到 URL
  search params：默认值（`current=1`、`size=10`）不写入 URL，刷新、分享链接及浏览器
  前进/后退均可还原列表状态。
- **全局客户端状态**（登录会话、主题、Toast）使用 Zustand，存放在 `src/stores/`；
  页面级临时状态使用 `useState`，表单使用 React Hook Form + Zod。
- 查询默认对 4xx（如参数错误、无权限）不重试，仅网络错误/5xx 重试一次；
  渲染异常由 `ErrorBoundary` 兜底（全局页面级 + 布局内容区按路由重置）。
- 不引入 Ramda 等通用函数式工具库，优先使用原生数组/对象方法与现有技术栈。
