# Printer Emulator
Простой эмулятор системы печати на Node.js с поддержкой gRPC, TCP и файлового вывода.  
Идеально подходит для тестирования принтеров, интеграций и систем уведомлений.

## Особенности
- **gRPC API** (с Connect) — для современных клиентов
- **TCP-сервер** — для совместимости со старыми устройствами
- **Очередь заданий** — на SQLite, с отложенной обработкой
- **Шаблоны печати** — через `.tpl`-файлы
- **Гибкая конфигурация** — через `.env`, CLI и значения по умолчанию
- **Тесты** — unit, integration, e2e
- **Автогенерация кода** — из `.proto` с помощью `protoc`

## Быстрый старт
1. **Установка зависимостей**
```bash
npm install
```
2. **Генерация gRPC-кода**
```bash
npm run generate - Это сгенерирует TypeScript-совместимые файлы в src/proto/generated/ на основе printer.proto. 
```
3. **Запуск сервера**
```bash
npm run server
```
Сервер запустит:
- gRPC на порту `5000`
- TCP-сервер на порту `5002`
4. **Запуск клиентов**

**gRPC-клиент:**`npm run client`
**TCP-клиент:** `npm run tcp`

## Конфигурация
Настройки можно задавать тремя способами (приоритет: `CLI` > `.env` > `значения по умолчанию`): Через `.env` файл

**Создай `.env` в корне:**
```bash
TCP_INPUT_PORT=port
TCP_OUTPUTS=localhost:port;printer.local:port
FILE_OUTPUTS=logs/path;backup.log
DB_PATH=path/database
TEMPLATES_DIR=./templates
OUTPUT_MODE=file
```
**Через CLI-аргументы**
```bash
node src/server.js \
  --tcp-input-port=5000 \
  --tcp-output=localhost:5001 \
  --file-output=output.log
```

## Структура проекта
```bash
src/
├── proto/               # .proto файлы
├── proto/generated/     # сгенерированный код (gRPC + Connect)
├── server.js            # основной сервер
├── services/
│   ├── processor.js     # обработчик очереди
│   └── printer.js       # gRPC-сервис
├── database/
│   └── queue.js         # работа с SQLite
├── templates/
│   ├── loader.js        # загрузка шаблонов
│   └── formatter.js     # подстановка в шаблон
├── output/
│   ├── tcp.js           # отправка по TCP
│   ├── file.js          # запись в файл
│   └── index.js         # менеджер вывода
└── config/
    └── env.js           # парсинг конфига
test/
├── unit/                # модульные тесты
├── integration/         # интеграционные тесты
└── e2e/                 # end-to-end тесты
```

## Тестирование
1. **Запуск всех тестов:** `npm run test`
2. **Unit-тесты:** `npm run test:unit` 
3. **Интеграционные тесты:** `npm run test:integration`
4. **End-to-end тесты:** `npm run test:e2e`

### Генерация кода
**Проект использует protoc для генерации:**
- gRPC-сервисов
- Типов (через *.d.ts)

**Убедись, что установлены:**
- protoc (компилятор Protocol Buffers)
- Плагины: protoc-gen-es и protoc-gen-connect-es
- Команда npm run generate делает всё автоматически. 
### Пример шаблона
**Создай файл:** `templates/default.tpl:`
```bash
[PRINT] {message}
Time: {timestamp}
```
**Будет заменено на:**
```bash
[PRINT] Счёт №12345
Time: 2025-07-28T12:34:56.789Z
```
## Зависимости
### Основные
- `@connectrpc/connect` — gRPC/Connect для Node.js
- `node:sqlite` — локальная БД (встроенная)
- `node:net` — TCP-сервер/клиент
### Для разработки
- `protoc-gen-es` — генерация JS/TS из `.proto`
- `protoc-gen-connect-es` — генерация Connect-сервисов

## Лицензия
MIT — свободно используй и модифицируй.