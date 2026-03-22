# YT CMS — YouTube Content Management System

Веб-додаток для управління командою створення YouTube контенту.

---

## 🚀 ДЕПЛОЙ ЗА 30 ХВИЛИН

### Крок 1 — Supabase (база даних)

1. Зайди на [supabase.com](https://supabase.com) → **New project**
2. Придумай назву проєкту та пароль БД
3. Зачекай ~2 хвилини поки запускається
4. Зайди в **SQL Editor** → натисни **New query**
5. Скопіюй увесь вміст файлу `supabase_schema.sql` і виконай
6. Зайди в **Settings → API** та скопіюй:
   - `Project URL`
   - `anon public` key

### Крок 2 — Створення адмін акаунту

1. В Supabase → **Authentication → Users** → **Add user**
2. Введи свій email та пароль
3. Скопіюй UUID нового юзера
4. В **SQL Editor** виконай:
```sql
INSERT INTO public.workers (auth_id, name, email, role, is_active)
VALUES ('ТВІЙ-UUID', 'Admin', 'твій@email.com', 'admin', true);
```

### Крок 3 — Gemini API Key (безкоштовно)

1. Зайди на [aistudio.google.com](https://aistudio.google.com)
2. **Get API key** → **Create API key**
3. Скопіюй ключ

### Крок 4 — GitHub

```bash
cd yt-cms
git init
git add .
git commit -m "Initial commit"
# Створи репо на github.com та push
git remote add origin https://github.com/ТВІЙ_ЮЗЕР/yt-cms.git
git push -u origin main
```

### Крок 5 — Vercel (деплой, безкоштовно)

1. Зайди на [vercel.com](https://vercel.com) → **Add New Project**
2. Вибери свій GitHub репозиторій
3. В **Environment Variables** додай:
   ```
   NEXT_PUBLIC_SUPABASE_URL = https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGci...
   NEXT_PUBLIC_GEMINI_API_KEY = AIzaSy...
   ```
4. Натисни **Deploy** — через ~2 хвилини отримаєш посилання!

---

## 📱 ЛОКАЛЬНИЙ ЗАПУСК (для тестування)

```bash
# 1. Встанови залежності
npm install

# 2. Створи файл з ключами
cp .env.example .env.local
# Відкрий .env.local і заповни ключі

# 3. Запусти
npm run dev

# Відкрий http://localhost:3000
```

---

## 👥 РОЛІ ВОРКЕРІВ

| Роль | Що робить |
|------|-----------|
| `admin` | Повний доступ, керує всим |
| `video_maker` | Генерує історію, Veo промпти |
| `preview_maker` | Робить обкладинки |
| `publisher` | Публікує на YouTube |

### Як додати воркера:
1. Зайди в `/admin/workers`
2. Натисни **Додати воркера**
3. Введи ім'я, email, пароль та роль
4. Воркер може одразу логінитись

---

## 🔑 API КЛЮЧІ

### ElevenLabs (озвучка)
- Зайди в `/admin/settings`
- Додай стільки ключів скільки хочеш
- Система автоматично ротує (бере ключ з найменшою кількістю запитів)

### Gemini (текстова генерація)
- Безкоштовно: 1500 запитів/день
- Достатньо для ~100-200 відео/день

---

## 📊 ФЛОУ РОБОТИ

```
Адмін → Створює задачу #N (ніша, мова, канал, воркери)
  ↓
Відеомейкер → /worker/video-maker → Генерує історію → Veo промпти → Назву → "Готово"
  ↓
Прев'юмейкер → /worker/preview-maker → Отримує промпти → Робить обкладинку → Завантажує в Drive → "Готово"
  ↓
Публікатор → /worker/publisher → Бачить відео+прев'ю в Drive → Публікує → Вставляє YT посилання → "Опубліковано"
  ↓
Адмін бачить всю статистику в реальному часі
```

---

## 💰 ВАРТІСТЬ

| Сервіс | Безкоштовно |
|--------|------------|
| Vercel | ✅ Безкоштовно |
| Supabase | ✅ До 500MB БД |
| Gemini | ✅ 1500 запитів/день |
| ElevenLabs | ⚠️ 10K символів/міс (потім $5+/міс) |

**Загалом: $0/місяць** на старті!
