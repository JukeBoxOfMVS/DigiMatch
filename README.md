# DigiMatch

Учебный pet-проект: веб-реализация классической игры «Чиселки» на стеке
**Vue 3 + Quasar**. Название продукта — DigiMatch
([ADR-0003](docs/adr/0003-nazvanie-digimatch.md)); техническое имя
каталога репозитория — `numbers`.

Главная цель проекта — не само приложение, а **практика системного анализа
и ведения проектной документации** по подходу docs-as-code: вся документация
живёт в этом репозитории в Markdown и меняется теми же коммитами, что и код.

## Структура документации

| Раздел | Что содержит |
|---|---|
| [docs/00-vision.md](docs/00-vision.md) | Концепция и границы проекта (Vision & Scope по К. Вигерсу) |
| [docs/01-glossary.md](docs/01-glossary.md) | Глоссарий терминов предметной области |
| [docs/02-requirements/](docs/02-requirements/) | Требования: user stories и use cases с критериями приёмки |
| [docs/03-architecture.md](docs/03-architecture.md) | Архитектура: arc42-lite + диаграммы C4 (Mermaid) |
| [docs/adr/](docs/adr/) | Architecture Decision Records — журнал принятых решений |
| [docs/04-sessions/](docs/04-sessions/) | Журнал сессий: резюме рабочих встреч заказчика и Claude |
| [docs/05-ideas.md](docs/05-ideas.md) | Реестр спонтанно возникающих идей |
| [docs/06-mvp-plan.md](docs/06-mvp-plan.md) | План реализации MVP по этапам |
| [CHANGELOG.md](CHANGELOG.md) | История значимых изменений проекта |

## Приложение

Код приложения — в каталоге [app/](app/) ([ADR-0005](docs/adr/0005-quasar-cli-typescript.md)):
Quasar CLI (Vite) + TypeScript + Pinia. Команды выполняются из `app/`:

```bash
npm run dev        # dev-сервер
npm run build      # production-сборка
npm run test       # юнит-тесты (Vitest)
npm run lint       # Prettier + ESLint
npm run typecheck  # проверка типов (vue-tsc)
```

## Соглашения

- Каждое требование имеет уникальный ID (`US-001`, `UC-001`) и не меняет его.
- Коммиты, реализующие требование, ссылаются на его ID в сообщении.
- Значимые технические решения фиксируются в ADR **до или сразу после** их принятия.
- Коммиты делаются по достижении **семи сессий** либо при необходимости
  сделать перерыв в работе (решение заказчика, сессия 4).
