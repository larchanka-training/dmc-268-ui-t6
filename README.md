# DMC-268 UI (Team 6)

Vite + React + TypeScript frontend for DMC-268 Team 6.

## Setup

Требуется Node.js 20+ и pnpm.

Начиная с Node.js 25 в дистрибутив не входит corepack, поэтому pnpm ставится напрямую:

```bash
npm install -g pnpm
```

Установка зависимостей (заодно подтягивает git-хуки через `prepare`):

```bash
pnpm install
```

Версия pnpm зафиксирована в поле `packageManager` в `package.json`.

## Run

Запуск dev-сервера фронтенда:

```bash
pnpm dev
```

Dev-сервер Vite настроен с прокси `server.proxy` для `/api` на локальный API (`http://localhost:8000`).
Для совместной работы фронтенда и бэкенда:

1. В репозитории `dmc-268-api-t6` запустить бэкенд:
   ```bash
   uv run uvicorn app.main:app --reload
   ```
   (сервер слушает `http://localhost:8000`).
2. В репозитории `dmc-268-ui-t6` запустить `pnpm dev`. Запросы к `/api/*` прозрачно проксируются на бэкенд в рамках единого origin, что позволяет работать с `HttpOnly` refresh-cookie без настройки CORS.
3. Переменные окружения задаются в файле `.env.local`:
   ```bash
   # Локальная разработка с dev GitHub App:
   VITE_GITHUB_CLIENT_ID=Iv23liZHUgB8jVdKQfJQ
   VITE_GITHUB_APP_SLUG=dmc268-t6-reviewer-dev
   VITE_USE_MOCKS=false
   ```
   - `VITE_GITHUB_CLIENT_ID` — Client ID зарегистрированного GitHub App для входа (`Iv23liZHUgB8jVdKQfJQ` для dev-стенда);
   - `VITE_GITHUB_APP_SLUG` — Slug зарегистрированного GitHub App для формирования ссылки подключения репозиториев (`dmc268-t6-reviewer-dev` для dev-стенда);
   - `VITE_USE_MOCKS` — при `true` включает мок-транспорт для автономной работы фронтенда без бэкенда;
   - `VITE_API_BASE_URL` — базовый префикс API (по умолчанию `/api`). При локальной разработке с Vite **не следует** указывать полный URL вида `http://localhost:8000/api`, иначе запросы пойдут мимо `server.proxy`, перестанут передаваться `HttpOnly`/`SameSite` cookies и авторизация сломается. Оставляйте значение по умолчанию (`/api`).
   - `VITE_DOCS_URL` — адрес пользовательской документации для пункта «Документация» в меню пользователя (необязательно; по умолчанию `https://staging.dmc268-t6.axyi.ru/docs`).
4. В настройках GitHub App указать Callback URL: `http://localhost:5173/auth/callback` (или `<origin>/auth/callback` для альтернативного порта/стенда).

## Docker-образ UI

Сборка из корня: `docker build -t dmc-268-ui:local .`. Контейнер отдаёт статику и `/health` на порту
`8080`. На staging и prod `/api/*` маршрутизирует edge-прокси ([docs/CICD.md](docs/CICD.md) §3), а в
compose без него этот маршрут включает переменная при старте контейнера, адрес backend в образ не
запекается:

```yaml
ui:
  image: dmc-268-ui:local
  environment:
    API_UPSTREAM: http://backend:8000
  ports:
    - '8080:8080'
```

- `API_UPSTREAM` — `http://<host>[:port]` без пути, иное значение останавливает контейнер. Имя
  резолвится через DNS на каждый запрос, поэтому UI может стартовать раньше backend. Имя только из
  `/etc/hosts` не найдётся и даст `502`: это касается `extra_hosts`, в том числе
  `host.docker.internal:host-gateway`. Для API на хосте укажите IP-адрес. С `read_only: true` нужны
  `tmpfs` на `/tmp` и `/etc/nginx/runtime` (владелец `101`).
- `VITE_GITHUB_CLIENT_ID` и `VITE_GITHUB_APP_SLUG` запекаются при сборке (`--build-arg`). Без client ID
  кнопка входа видна, но отключена. Образ `:staging` несёт данные staging App, для своего стенда его
  нужно пересобрать.
- `VITE_DOCS_URL` тоже запекается: без него пункт «Документация» ведёт на staging-адрес.

Проверка образа: `pnpm smoke:image dmc-268-ui:local`.

## Landing

Публичный лендинг продукта — отдельное приложение в `landing/` (пакет pnpm workspace). С основным
приложением в `src/` общего кода нет. Зависимости ставятся общим `pnpm install` из корня.

Docker-образ лендинга собирается из корня: `docker build -f landing/Dockerfile .`. Адрес
приложения для кнопок задаётся при старте контейнера переменной `APP_URL` (обязательна).
`VITE_GITHUB_APP_SLUG` передаётся при сборке для ссылки установки App в инструкции агенту и ссылки
**GitHub App** в подвале; без него их нет. Выкат на `staging.<APP_DOMAIN>` описан в
[docs/CICD.md](docs/CICD.md) §4.1.

```bash
cd landing
pnpm dev           # dev-сервер на http://127.0.0.1:5180
pnpm build         # сборка в landing/dist
pnpm preview       # просмотр сборки на том же порту
pnpm check-types   # проверка типов
pnpm test          # vitest run
```

Сервер слушает только `127.0.0.1`; на удалённой машине смотреть через SSH-туннель
(`ssh -L 5180:127.0.0.1:5180 <host>`). Адрес приложения для кнопок «Try it now» лендинг читает в рантайме из
`/config.json` (`{ "appUrl": "https://..." }`); без файла используется адрес по умолчанию из
`src/lib/appUrl.ts`. Файл пишет nginx образа лендинга из переменной `APP_URL` (#91).

## Build

```bash
pnpm build
```

## Test

```bash
pnpm test          # vitest run
```

## Lint & format

```bash
pnpm lint          # eslint + stylelint + knip
pnpm lint:es       # только eslint
pnpm lint:css      # только stylelint
pnpm lint:dead     # только knip, мёртвый код (docs/CICD.md §11)
pnpm format        # prettier --write
pnpm format:check  # prettier --check
```

## Type check

```bash
pnpm check-types
```

## Git hooks

Хуки ставит Husky при `pnpm install`.

| Хук          | Что делает                                                          |
| ------------ | ------------------------------------------------------------------- |
| `pre-commit` | `lint-staged`: eslint `--fix`, prettier, stylelint по staged-файлам |
| `pre-push`   | `pnpm check-types` и `pnpm lint` по всему проекту                   |

Проверка типов намеренно не входит в `pre-commit`: `tsc` анализирует проект
целиком и на подмножестве staged-файлов даёт недостоверный результат.

## Дизайн-система

Все экраны строятся на дизайн-системе Flat Console (`src/shared/ui`): Ant Design в нашей теме и
свои компоненты. Базовые компоненты берутся только из неё.

- Спецификация со всеми числами, правилами и чеклистом для нового компонента:
  [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).
- Витрина компонентов: `pnpm storybook`, затем http://localhost:6006.

## Конфигурация

| Файл                    | Назначение                                                             |
| ----------------------- | ---------------------------------------------------------------------- |
| `tsconfig.json`         | solution-файл, ссылается на `tsconfig.app.json` и `tsconfig.node.json` |
| `tsconfig.app.json`     | исходники в `src/`, строгий режим                                      |
| `tsconfig.node.json`    | конфиги сборки (`vite.config.ts`)                                      |
| `eslint.config.js`      | flat config, type-aware правила typescript-eslint                      |
| `.prettierrc.json`      | форматирование                                                         |
| `stylelint.config.js`   | линтинг CSS                                                            |
| `lint-staged.config.js` | задачи pre-commit                                                      |
| `pnpm-workspace.yaml`   | пакеты workspace (`landing`), allowlist postinstall-скриптов           |
