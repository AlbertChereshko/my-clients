# Настройка входа через Google (Web application)

Нужен один раз. Результат: Client ID, который подставляется в сборку.

## 1. Проект в Google Cloud

1. Откройте https://console.cloud.google.com и войдите личным аккаунтом Google.
2. Вверху нажмите выбор проекта → **New project**. Имя: `My Clients`. Нажмите **Create**.
3. Убедитесь, что проект выбран вверху.

## 2. Экран согласия (OAuth consent screen)

1. Меню → **Google Auth Platform** → **Branding** (или **OAuth consent screen**).
2. Заполните: **App name** `My Clients`, **User support email** — ваша почта, **Developer contact** — та же почта.
3. **Audience**: выберите **External**.
4. Сохраните. Пока статус **Testing**, входить смогут только пользователи из списка **Test users**. Добавьте туда свою почту (раздел **Audience** → **Test users** → **Add users**).

Области доступа (scopes) для входа менять не нужно: достаточно `openid`, `email` и `profile`, которые Google добавляет сам.

## 3. Создание Client ID

1. Меню → **Google Auth Platform** → **Clients** (или https://console.cloud.google.com/auth/clients).
2. Нажмите **Create client**.
3. **Application type**: **Web application**.
4. **Name**: `My Clients web`.
5. **Authorized JavaScript origins** → **Add URI**:
   - `https://albertchereshko.github.io` (для опубликованной версии);
   - `http://localhost:5173` (для локальной проверки, если запускаете `npm run dev`).
   Важно: только схема и домен, **без** `/my-clients/` и без слеша в конце.
6. **Authorized redirect URIs** не нужны для кнопки «Войти через Google».
7. Нажмите **Create**. Появится окно с **Client ID** вида `1234567890-abc….apps.googleusercontent.com`. Скопируйте его. **Client secret** не нужен: приложение работает в браузере.

## 4. Передача Client ID в приложение

**Для GitHub Pages (основной путь):**

1. Репозиторий → **Settings** → **Secrets and variables** → **Actions** → вкладка **Variables** → **New repository variable**.
2. Name: `VITE_GOOGLE_CLIENT_ID`, Value: ваш Client ID. Сохраните.
3. Запустите деплой заново: вкладка **Actions** → **Deploy GitHub Pages** → **Run workflow**.

**Для локальной разработки:**

1. В папке проекта создайте файл `.env.local` (он не попадает в git).
2. Добавьте строку: `VITE_GOOGLE_CLIENT_ID=ваш-client-id`.
3. Перезапустите `npm run dev`.

## 5. Проверка

1. Откройте приложение, нажмите шестерёнку → **Аккаунт** → **Войти через Google**.
2. Выберите аккаунт из списка тестовых пользователей.
3. В меню появятся фото, имя и почта мастера.

## Типичные ошибки

| Ошибка | Причина | Что сделать |
|---|---|---|
| `origin_mismatch` / «Ошибка 400» | Адрес сайта не добавлен в JavaScript origins | Добавьте точный `https://albertchereshko.github.io` |
| «Access blocked» / «не завершена проверка» | Почта не в списке Test users | Добавьте почту в Audience → Test users |
| Кнопка есть, но надпись «не настроено» | Не задана переменная `VITE_GOOGLE_CLIENT_ID` | Проверьте Variables и заново запустите деплой |
| Кнопки нет вовсе | Нет интернета или заблокирован accounts.google.com | Проверьте соединение |

Client ID не является секретом, его можно хранить в репозитории. Секретные данные (client secret, ключи сервера) сюда не нужны.
