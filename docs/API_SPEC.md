# 🔌 YedidNefesh — REST API Specification (v1.0)

**Base URL:** `/api/v1`  
**Content-Type:** `application/json`  
**Authentication:** `Authorization: Bearer <ACCESS_TOKEN>` (Access Token in memory, Refresh Token in `httpOnly` cookie)

---

## 📌 מבנה תגובות גלובלי (Standard Response Envelope)

### תגובת הצלחה (`200 OK` / `201 Created`)
```json
{
  "success": true,
  "data": {}
}
```

### תגובת שגיאה (`4xx` / `5xx`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "תיאור ברור של השגיאה",
    "details": []
  }
}
```

* **`400 BAD_REQUEST` / `VALIDATION_ERROR`**: שדות חסרים או קלט לא תקין.
* **`401 UNAUTHORIZED` / `TOKEN_EXPIRED`**: חסר `accessToken` או שפג תוקפו (מפעיל קריאת `/auth/refresh` בלקוח).
* **`403 FORBIDDEN`**: למשתמש המחובר אין הרשאה מתאימה (`role` או בעלות על המשאב).
* **`404 NOT_FOUND`**: המשאב המבוקש לא נמצא.
* **`409 CONFLICT`**: התנגשות נתונים (מייל קיים, לייק כפול, או קישור יוטיוב כפול).
* **`500 INTERNAL_SERVER_ERROR`**: שגיאת שרת פנימית.

---

## 1. אימות ומשתמשים (`Auth & Users`)

### 1.1 הרשמה למערכת
* **Endpoint:** `POST /api/v1/auth/register`
* **Access:** Public
* **Request Body:**
```json
{
  "username": "yael_s",
  "email": "yael@example.com",
  "password": "StrongPassword123",
  "preferredCategories": ["65f1a2b3c4d5e6f7a8b9c011", "65f1a2b3c4d5e6f7a8b9c012"]
}
```
* **Response (`201 Created`):** מגדיר עוגיית `refreshToken` (`httpOnly`) ומחזיר:
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "_id": "65f1a2b3c4d5e6f7a8b9c0d1",
      "username": "yael_s",
      "email": "yael@example.com",
      "role": "user",
      "preferredCategories": ["65f1a2b3c4d5e6f7a8b9c011", "65f1a2b3c4d5e6f7a8b9c012"],
      "hasChannel": false,
      "hasBusinessProfile": false
    }
  }
}
```

### 1.2 התחברות למערכת
* **Endpoint:** `POST /api/v1/auth/login`
* **Access:** Public
* **Request Body:**
```json
{
  "email": "yael@example.com",
  "password": "StrongPassword123"
}
```
* **Response (`200 OK`):** מגדיר עוגיית `refreshToken` (`httpOnly`) ומחזיר `accessToken` + אובייקט `user` (כולל דגלי `hasChannel` ו-`hasBusinessProfile`).

### 1.3 חידוש Access Token
* **Endpoint:** `POST /api/v1/auth/refresh`
* **Access:** Public (קורא את עוגיית `refreshToken` שנשלחת אוטומטית מהדפדפן)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### 1.4 התנתקות
* **Endpoint:** `POST /api/v1/auth/logout`
* **Access:** Authenticated
* **Response (`200 OK`):** מנקה את עוגיית `refreshToken` ומחזיר:
```json
{
  "success": true,
  "data": {
    "message": "התנתקת בהצלחה"
  }
}
```

### 1.5 קבלת ועדכון פרופיל משתמש
* **GET פרופיל מחובר:** `GET /api/v1/users/me` (`Authenticated`)
* **PUT עדכון פרופיל:** `PUT /api/v1/users/me` (`Authenticated`)
  * **Request Body:**
  ```json
  {
    "username": "yael_shraga",
    "bio": "שיתופי חיזוק ולימוד יומי",
    "avatarUrl": "https://example.com/avatar.jpg",
    "preferredCategories": ["65f1a2b3c4d5e6f7a8b9c011"]
  }
  ```

---

## 2. ערוצים וסרטונים (`Channels & Videos — YouTube Media Architecture`)

### 2.1 פתיחה וצפייה בערוץ
* **POST יצירת ערוץ:** `POST /api/v1/channels` (`Authenticated` — יוצר רשומת `Channel` עבור המשתמש)
  * **Request Body:**
  ```json
  {
    "name": "חיזוק יומי בפרשה",
    "description": "שיעורים קצרים והרצאות עומק למתחזקים",
    "bannerUrl": "https://example.com/banner.jpg"
  }
  ```
* **GET פרטי ערוץ וסרטוניו:** `GET /api/v1/channels/:id` (`Public`)

### 2.2 פרסום סרטון חדש (קישור YouTube)
* **Endpoint:** `POST /api/v1/videos`
* **Access:** Authenticated (בעל `Channel` פעיל או `admin`)
* **Request Body:**
```json
{
  "title": "כוחה של מילה טובה",
  "description": "הרצאה על שמירת הלשון וחיזוק בין אדם לחברו",
  "youtubeUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "categoryId": "65f1a2b3c4d5e6f7a8b9c011",
  "tags": ["אמונה", "פרשת שבוע"],
  "status": "published"
}
```
* **Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "_id": "65f3c4d5e6f7a8b9c0d3",
    "title": "כוחה של מילה טובה",
    "youtubeUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "youtubeVideoId": "dQw4w9WgXcQ",
    "thumbnailUrl": "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    "channelId": "65f2b3c4d5e6f7a8b9c0d2",
    "categoryId": "65f1a2b3c4d5e6f7a8b9c011",
    "tags": ["אמונה", "פרשת שבוע"],
    "status": "published",
    "viewsCount": 0,
    "likesCount": 0
  }
}
```

### 2.3 חיפוש סרטונים וצפייה בסרטון בודד
* **GET חיפוש וסינון סרטונים:** `GET /api/v1/videos?search=אמונה&category=65f...&page=1&limit=12` (`Public` — מחזיר רק `status: "published"`)
* **GET צפייה בסרטון בודד:** `GET /api/v1/videos/:id` (`Public` עבור `published`, בעלים/מנהל עבור `draft` או `hidden`)
* **POST רישום צפייה (TTL 30 דקות):** `POST /api/v1/videos/:id/view` (`Public` / `Authenticated` — מגדיל `viewsCount` רק אם לא נרשמה צפייה מאותו משתמש/מזהה ב-30 הדקות האחרונות)
* **PUT / DELETE עדכון ומחיקת סרטון:** `PUT /api/v1/videos/:id` | `DELETE /api/v1/videos/:id` (`Owner` or `admin`)
  * **Request Body (`PUT`):**
  ```json
  {
    "title": "כותרת מעודכנת",
    "description": "תיאור מעודכן",
    "status": "hidden",
    "tags": ["אמונה", "חיזוק יומי"]
  }
  ```

---

## 3. פיד מאוחד והמלצות (`Unified Feed & AI Recommendations`)

### 3.1 שליפת הפיד הראשי (תכנים + המלצות AI + מודעות ממומנות)
* **Endpoint:** `GET /api/v1/feed`
* **Access:** Public / Authenticated (משקלל `preferredCategories`, מעקבים לפי `FOLLOWER_WEIGHT=50`, והיסטוריית צפייה; חוזר לדירוג פופולריות אם קריאת ה-AI חורגת מ-`AI_TIMEOUT_MS=3000`)
* **Query Parameters:** `?page=1&limit=12&category=65f...`
* **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "itemType": "video",
        "recommendationReason": "מותאם לתחומי העניין שלך",
        "video": {
          "_id": "65f3c4d5e6f7a8b9c0d3",
          "title": "כוחה של מילה טובה",
          "youtubeVideoId": "dQw4w9WgXcQ",
          "thumbnailUrl": "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
          "viewsCount": 120,
          "likesCount": 25
        }
      },
      {
        "itemType": "ad",
        "campaignId": "65f5...",
        "creative": {
          "title": "יריד ספרי יהדות והתחזקות",
          "youtubeUrl": "https://www.youtube.com/watch?v=...",
          "targetUrl": "https://example.com"
        }
      }
    ],
    "page": 1,
    "hasMore": true
  }
}
```

---

## 4. אינטראקציות חברתיות ופורומים מתוזמנים (`Social & Scheduled Forums`)

### 4.1 לייקים, מעקבים, מועדפים והיסטוריה
* **לייקים:** `POST /api/v1/videos/:id/like` | `DELETE /api/v1/videos/:id/like` (`Authenticated`)
* **מעקב אחר ערוץ:** `POST /api/v1/channels/:id/follow` | `DELETE /api/v1/channels/:id/follow` (`Authenticated`)
* **מועדפים:** `GET /api/v1/users/me/favorites` | `POST /api/v1/videos/:id/favorite` | `DELETE /api/v1/videos/:id/favorite` (`Authenticated`)
* **היסטוריית צפייה:** `GET /api/v1/users/me/history` (`Authenticated`)

### 4.2 תגובות לסרטונים
* **GET תגובות:** `GET /api/v1/videos/:id/comments` (`Public`)
* **POST הוספת תגובה:** `POST /api/v1/videos/:id/comments` (`Authenticated`)
  * **Request Body:**
  ```json
  {
    "content": "תודה על השיעור!",
    "parentCommentId": null
  }
  ```
* **DELETE מחיקת תגובה:** `DELETE /api/v1/comments/:id` (`Owner` or `admin`)

### 4.3 פורומים מתוזמנים (`ForumTopic` & `ForumPost`)
* **GET רשימת נושאי דיון פעילים:** `GET /api/v1/forums/topics?videoId=65f...` (`Public`)
* **POST יצירת נושא דיון מתוזמן:** `POST /api/v1/forums/topics` (`Authenticated` — יוצר ערוץ או `admin`)
  * **Request Body:**
  ```json
  {
    "title": "דיון שבועי: פרשת השבוע והתמודדות יומיומית",
    "description": "שאלות ותובנות בעקבות השיעור",
    "videoId": "65f3c4d5e6f7a8b9c0d3",
    "opensAt": "2026-12-10T18:00:00Z",
    "closesAt": "2026-12-12T22:00:00Z"
  }
  ```
* **GET הודעות בפורום:** `GET /api/v1/forums/topics/:topicId/posts` (`Public`)
* **POST פרסום תגובה בפורום (פעיל רק בחלון הזמן `opensAt` - `closesAt`):** `POST /api/v1/forums/topics/:topicId/posts` (`Authenticated`)
  * **Request Body:**
  ```json
  {
    "content": "הנקודה המרכזית שלקחתי מהשיעור..."
  }
  ```

---

## 5. פרסום עסקי ובקרת מנהל (`Business Ads & Admin`)

### 5.1 פרופיל עסקי וקמפיינים
* **POST יצירת פרופיל עסקי:** `POST /api/v1/business-profiles` (`Authenticated`)
  * **Request Body:**
  ```json
  {
    "businessName": "מדרשת אור החיים",
    "contactEmail": "info@example.com",
    "description": "לימודי יהדות והתחזקות לנשים"
  }
  ```
* **POST יצירת קמפיין פרסומי:** `POST /api/v1/campaigns` (`Authenticated` — בעל `BusinessProfile` מאושר)
  * **Request Body:**
  ```json
  {
    "name": "קמפיין הרשמה לסמסטר חורף",
    "budgetTotal": 1000,
    "budgetDaily": 100,
    "targetCategories": ["65f1a2b3c4d5e6f7a8b9c011"],
    "startDate": "2026-12-10T00:00:00Z",
    "endDate": "2026-12-31T23:59:59Z",
    "creative": {
      "title": "הצטרפי ללימודי ערב במדרשה",
      "youtubeUrl": "https://www.youtube.com/watch?v=...",
      "targetUrl": "https://example.com/register"
    }
  }
  ```
* **GET קמפיינים של המפרסם (כולל `spent` ו-CTR):** `GET /api/v1/campaigns/my` (`Authenticated`)
* **POST תיעוד חשיפה או הקלקה על מודעה:** `POST /api/v1/campaigns/:id/events` (`Public`)
  * **Request Body:** `{ "eventType": "impression" }` או `{ "eventType": "click" }`

### 5.2 ניהול ובקרה (`Admin Only` — `role === "admin"`)
* **אישור / דחיית קמפיין:** `PUT /api/v1/admin/campaigns/:id/review`
  * **Request Body:** `{ "status": "approved" }` או `{ "status": "rejected", "reason": "תוכן לא תואם" }`
* **ניהול משתמשים (חסימה/שחרור):** `GET /api/v1/admin/users` | `PUT /api/v1/admin/users/:id/status`
* **טיפול בדיווחי תוכן:** `GET /api/v1/admin/reports` | `PUT /api/v1/admin/reports/:id/resolve`