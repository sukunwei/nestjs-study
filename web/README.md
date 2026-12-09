# Nest zero to one · 后台管理

The admin console of the [nest-zero-to-one](../) API. React, Zustand, Tailwind
and TypeScript, built with Vite.

## 运行

Two processes: the backend and the console.

```bash
# 1. the backend, from the repository root
yarn install
yarn start          # http://localhost:3000

# 2. the console, from web/
cd web
yarn install
yarn dev            # http://localhost:5173
```

The console's dev server forwards the API's paths to the backend, so both sit
on one origin in the browser and the backend needs no CORS setting.

| | |
| --- | --- |
| the console | http://localhost:5173 |
| the API | http://localhost:3000/nest-zero-to-one |
| the API's own documentation | http://localhost:3000/api-doc/ |

Vite takes the next free port when 5173 is taken, and it says which one it
took.

If the backend runs somewhere else, point the proxy at it:

```bash
VITE_API_TARGET=http://192.168.1.10:3000 yarn dev
```

And if the API does not sit under the `nest-zero-to-one` prefix:

```bash
VITE_API_BASE_URL=/api yarn dev
```

## 测试

```bash
yarn test
```

The console's tests need no backend, no MySQL and no Redis: the API is stubbed.

## 构建

```bash
yarn build      # 类型检查 + 打包到 dist/
yarn preview    # 本地看看打包的结果
```

## 结构

```
web/src/
  api/         the client: the one place that knows the API's two answer shapes
  auth/        the role → action mapping
  components/  the layout, and the guard for the screens that need a session
  pages/       the screens
  stores/      the Zustand stores: the session, the users, the commodities
  test/        the helpers the tests share
```

## 它跟后端的关系

The console is a client of the API the backend already serves. The backend's
OpenAPI document at `/api-doc-json` describes every request the console makes,
and is the reference for the types in `src/api/types.ts`.

The console keeps the token in `localStorage` and reads the role out of it to
decide which buttons to draw. The API is still the one that decides what is
allowed: a hidden button is a courtesy, not a permission.
