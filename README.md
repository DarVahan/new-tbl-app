Mini App prototype — Запись в салон

Что внутри
- index.html — одностраничный prototype, mobile-first
- styles.css — простая тема (light/dark toggle)
- app.js — логика: список салонов → детали → календарь (слоты) → подтверждение

Цель
Демонстрировать:
- Чтение ThemeParams (fallback) и простая тёмная тема
- Рендер списка салонов, выбор услуги и мастера
- Генерация доступных слотов (гранулярность 30 мин)
- Отправка данных бронирования через Telegram.WebApp.sendData (если доступно) или лог в консоль

Как запустить локально
Откройте `e:/tsragravorum/tellpp/prototype/index.html` в браузере (локальное открытие файлов работает). Для корректного тестирования в WebView вы можете поднять локальный HTTP-сервер и открыть URL.

Пример (PowerShell):

python -m http.server 8000
# затем откройте http://localhost:8000/prototype/ в браузере

Или используйте Live Server в VS Code.

Тесты и интеграция с Telegram
- Для реального Telegram Mini App встраивания WebView объект `window.Telegram.WebApp` будет доступен; вызов `Telegram.WebApp.sendData(JSON.stringify(payload))` отправит payload боту.
- Перед интеграцией убедитесь, что bot/backend подтверждает наличие слота и выполняет атомарную вставку записи (race conditions).

Дальше можно:
- Заменить mock-данные на API-запросы
- Добавить reserve-on-select для защиты слотов
- Улучшить календарную логику (учёт смен, исключений, таймзон)
- Экспортировать Figma wireframes на основе прототипа

Если хотите, я могу:
- Подготовить Figma-frames по этому макету
- Подключить реальный Telegram.WebApp.sendData и добавить обработку ответов от сервера
- Написать простое Node/Express API для демонстрации брони и проверки конфликтов
