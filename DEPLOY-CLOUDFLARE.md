# Cloudflare Pages

Текущий технический адрес: https://simal-house.pages.dev/ (русский: /ru/, английский: /en/).
Проект: `simal-house`, production-ветка: `main`. Домены: `gardenhouse.ge` и `www.gardenhouse.ge` (подключены 05.12.2026 как custom domains проекта; зона на DNS Cloudflare). В `site.config.mjs` `baseUrl: 'https://gardenhouse.ge'`; индексация пока выключена (`index: false`).

Команды из `D:/aibrain/04_projects/GHGE/landing-variants`:

```powershell
npx wrangler whoami
node build.mjs
npx wrangler pages deploy dist --project-name=simal-house --branch=main --commit-dirty=true
```

Если вход отсутствует:

```powershell
npx wrangler login --device --browser=false --scopes account:read user:read pages:write
```

Открыть выданный Cloudflare адрес, ввести код из терминала и подтвердить доступ. `offline_access` добавляется Wrangler автоматически; передавать его в `--scopes` не нужно. Разрешений Pages Write, Account Read и стандартных User Read / Background Access достаточно для этой публикации. Предупреждение Wrangler об остальных стандартных scopes не означает, что нужны права на DNS, Workers или биллинг.

Причина прежнего сообщения `A permission error occurred while accessing the file system`: в журнале фактически `listen EACCES: permission denied ::1:8976`. Это запрет открытия локального порта OAuth, а не права на файлы. Device flow обходит локальный callback; ACL не менялись.

05.12.2026 опубликован deployment `50ffcb02-2e91-49a1-bd1f-65e3d433bddf`. Статус Production / main подтверждён через Wrangler. Основной технический адрес отдаёт актуальные страницы, промоскрипт, orbit viewer, MP4 и GLB с HTTP200. Индексация пока выключена настройкой `site.index=false`.

05.12.2026 обновлено: deployment `ab84bf32`, https://ab84bf32.simal-house.pages.dev. На основном https://simal-house.pages.dev/ru/ проверены версия calculator.js?v=kit4, quiz-geometry для Наины, комплект по умолчанию и выбранная сборка. Проверка баннера выполнена на основном техническом домене:30секунд, старые флаги, восстановление после форм/диалогов, повторная загрузка, закрытие, заблокированное хранилище и успешная заявка. gardenhouse.ge не подключался.

05.12.2026: deployment `7210f25d`, https://7210f25d.simal-house.pages.dev, из коммита `f1b06ef` репозитория https://github.com/890su/gardenhouse.ge. На основном адресе проверены calculator.js?v=site5, окружение quiz-site,240 деталей Диогу, отсутствие людей, высота камеры2.400м и переходы опций вперёд/назад без сброса построенных частей. Исходный квиз и его ассеты не изменены относительно начального c85dc72.

05.12.2026: deployment `6cbd467c`, https://6cbd467c.simal-house.pages.dev, из `1b556d1` — явный расчёт: опции сначала, сумма и переход3D только после кнопки. Основной домен отдаёт calculator.js?v=calculate6 и новые same-scene preview.webp. Проверены desktop, грузинский/английский mobile390 и узкий русский mobile320 без горизонтального переполнения; черновик не попадает в рассчитанную заявку и не запускает сборку.
