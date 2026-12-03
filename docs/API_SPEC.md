# 🔌 YedidNefesh — REST API Specification (`docs/API_SPEC.md`)

**Base URL:** `/api`  
**Content-Type:** `application/json` (except file uploads which use `multipart/form-data`)  
**Authentication:** Bearer Token in header: `Authorization: Bearer <JWT_TOKEN>`

---

## 📌 קודי שגיאה גלובליים (Standard Error Responses)
כל שגיאה מהשרת תחזור במבנה אחיד:

```json
{
  "success": false,
  "message": "תיאור ברור של השגיאה",
  "errors": ["פירוט שדות לא תקינים (אופציונלי)"]
}
```

* **`400 Bad Request`**: שדות חסרים או קלט לא תקין (ולידציה).
* **`401 Unauthorized`**: חסר טוקן אימות או שהטוקן פג תוקף / לא תקין.
* **`403 Forbidden`**: למשתמש המחובר אין הרשאה מתאימה (Role או בעלות על המשאב).
* **`404 Not Found`**: המשאב המבוקש (סרטון, ערוץ, משתמש, קמפיין) לא נמצא.
* **`409 Conflict`**: התנגשות נתונים (למשל מייל שכבר רשום או לייק כפול).
* **`500 Internal Server Error`**: שגיאת שרת פנימית או כשל בשירות חיצוני.

---

## 1. אימות ומשתמשים (`Auth & Users`)

### 1.1 הרשמה למערכת
* **Endpoint:** `POST /api/auth/register`
* **Access:** Public
* **Request Body:**
```json
{
  "username": "yael_s",
  "email": "yael@example.com",
  "password": "StrongPassword123",
  "interests": ["אמונה וביטחון", "פרשת שבוע"]
}
```
* **Response (`201 Created`):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "65f1a2b3c4d5e6f7a8b9c0d1",
    "username": "yael_s",
    "email": "yael@example.com",
    "roles": ["viewer"],
    "interests": ["אמונה וביטחון", "פרשת שבוע"]
  }
}
```

### 1.2 התחברות למערכת
* **Endpoint:** `POST /api/auth/login`
* **Access:** Public
* **Request Body:**
```json
{
  "email": "yael@example.com",
  "password": "StrongPassword123"
}
```
* **Response (`200 OK`):** זהה למבנה התשובה בהרשמה (`token` + `user`).

### 1.3 קבלת פרטי המשתמש המחובר
* **Endpoint:** `GET /api/users/me`
* **Access:** Authenticated (`Any Role`)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "user": {
    "_id": "65f1a2b3c4d5e6f7a8b9c0d1",
    "username": "yael_s",
    "email": "yael@example.com",
    "profileImage": "https://res.cloudinary.com/...",
    "bio": "מתחזקת ולומדת פרשת שבוע",
    "roles": ["viewer", "creator"],
    "interests": ["אמונה וביטחון", "פרשת שבוע"]
  }
}
```

### 1.4 עדכון פרופיל ותחומי עניין
* **Endpoint:** `PUT /api/users/me`
* **Access:** Authenticated (`Any Role`)
* **Request Body:**
```json
{
  "username": "yael_shraga",
  "bio": "שיתופי חיזוק יומיים",
  "profileImage": "https://res.cloudinary.com/...",
  "interests": ["אמונה וביטחון", "הלכה יומית"]
}
```
* **Response (`200 OK`):** מחזיר את אובייקט ה-`user` המעודכן.

---

## 2. ערוצים ותכנים (`Channels, Lectures, Shorts & Stories`)

### 2.1 פתיחת ערוץ יוצר / מרצה
* **Endpoint:** `POST /api/channels`
* **Access:** Authenticated (מעדכן אוטומטית את תפקיד המשתמש ל-`creator`)
* **Request Body:**
```json
{
  "name": "חיזוק יומי בפרשה",
  "description": "שיעורים קצרים והרצאות עומק למתחזקים",
  "bannerUrl": "https://res.cloudinary.com/..."
}
```
* **Response (`201 Created`):**
```json
{
  "success": true,
  "channel": {
    "_id": "65f2b3c4d5e6f7a8b9c0d2",
    "ownerId": "65f1a2b3c4d5e6f7a8b9c0d1",
    "name": "חיזוק יומי בפרשה",
    "description": "שיעורים קצרים והרצאות עומק למתחזקים",
    "subscribersCount": 0
  }
}
```

### 2.2 קבלת פרטי ערוץ וסרטוניו
* **Endpoint:** `GET /api/channels/:id`
* **Access:** Public
* **Response (`200 OK`):** מחזיר את פרטי הערוץ + מערך `videos` הציבוריים של הערוץ.

### 2.3 העלאת סרטון (הרצאה / שורט / שיתוף חיזוק)
* **Endpoint:** `POST /api/videos`
* **Access:** Authenticated (`Creator` / `Admin`)
* **Content-Type:** `multipart/form-data`
* **Request Fields:**
  * `videoFile`: קובץ וידאו (עד 60 שניות עבור `short`).
  * `thumbnailFile`: קובץ תמונה (אופציונלי).
  * `title`: כותרת הסרטון (חובה).
  * `description`: תיאור התוכן.
  * `contentType`: `"lecture"` | `"short"` | `"community_story"` (חובה).
  * `speakerName`: שם המרצה / הרב / המשתף.
  * `categoryId`: מזהה קטגוריה (`ObjectId`).
  * `tags`: מחרוזת תגיות מופרדות בפסיקים (`"אמונה,פרשת שבוע,ביטחון"`).
  * `visibility`: `"public"` | `"private"` (ברירת מחדל: `"public"`).
* **Response (`201 Created`):**
```json
{
  "success": true,
  "video": {
    "_id": "65f3c4d5e6f7a8b9c0d3",
    "title": "כוחה של מילה טובה",
    "contentType": "lecture",
    "speakerName": "הרב יצחק כהן",
    "videoUrl": "https://res.cloudinary.com/...",
    "thumbnailUrl": "https://res.cloudinary.com/...",
    "channelId": "65f2b3c4d5e6f7a8b9c0d2",
    "tags": ["אמונה", "פרשת שבוע"],
    "chapters": [],
    "viewsCount": 0,
    "likesCount": 0,
    "visibility": "public"
  }
}
```

### 2.4 קבלת רשימת סרטונים וחיפוש
* **Endpoint:** `GET /api/videos`
* **Access:** Public
* **Query Parameters:** `?search=אמונה&contentType=lecture&category=65f...&sort=popular&page=1&limit=12`
* **Response (`200 OK`):**
```json
{
  "success": true,
  "total": 45,
  "page": 1,
  "pages": 4,
  "videos": [
    {
      "_id": "65f3c4d5e6f7a8b9c0d3",
      "title": "כוחה של מילה טובה",
      "contentType": "lecture",
      "speakerName": "הרב יצחק כהן",
      "thumbnailUrl": "https://res.cloudinary.com/...",
      "viewsCount": 120,
      "likesCount": 25
    }
  ]
}
```

### 2.5 קבלת פיד שורטים (Shorts Feed)
* **Endpoint:** `GET /api/videos/shorts`
* **Access:** Public
* **Query Parameters:** `?page=1&limit=10`
* **Response (`200 OK`):** מחזיר רשימת סרטונים מסוג `contentType: "short"` ו-`visibility: "public"`.

### 2.6 קבלת סרטון בודד לצפייה (ומעלה מונה צפיות)
* **Endpoint:** `GET /api/videos/:id`
* **Access:** Public (עבור `public`) / Owner or Admin (עבור `private`)
* **Response (`200 OK`):** מחזיר את אובייקט ה-`video` המלא כולל `chapters` ופרטי ה-`channel`.

### 2.7 עדכון ומחיקת סרטון
* **Endpoints:** `PUT /api/videos/:id` | `DELETE /api/videos/:id`
* **Access:** Owner of Video or `Admin`
* **Request Body (`PUT`):**
```json
{
  "title": "כותרת מעודכנת",
  "description": "תיאור מעודכן",
  "visibility": "private",
  "tags": ["אמונה", "חיזוק יומי"]
}
```
* **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "הסרטון עודכן/נמחק בהצלחה"
}
```

---

## 3. אינטראקציות חברתיות וקהילה (`Social & Community`)

### 3.1 סימון והסרת לייק
* **Endpoints:** `POST /api/videos/:id/like` | `DELETE /api/videos/:id/like`
* **Access:** Authenticated (`Any Role`)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "likesCount": 26,
  "isLiked": true
}
```

### 3.2 תגובות ותגובות משנה (Nested Comments)
* **GET תגובות לסרטון:** `GET /api/videos/:id/comments` (`Public`)
* **POST הוספת תגובה:** `POST /api/videos/:id/comments` (`Authenticated`)
  * **Request Body:**
  ```json
  {
    "content": "חיזוק מדהים, תודה רבה!",
    "parentCommentId": null
  }
  ```
  * **Response (`201 Created`):** מחזיר את אובייקט התגובה החדשה כולל פרטי המשתמש (`username`, `profileImage`).
* **PUT / DELETE עריכה ומחיקת תגובה:** `PUT /api/comments/:id` | `DELETE /api/comments/:id` (`Owner of Comment` or `Admin`)

### 3.3 מעקב אחר ערוץ (Follow / Unfollow)
* **Endpoints:** `POST /api/channels/:id/follow` | `DELETE /api/channels/:id/follow`
* **Access:** Authenticated (`Any Role`)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "subscribersCount": 142,
  "isSubscribed": true
}
```

### 3.4 שמירה למועדפים והיסטוריית צפייה
* **מועדפים:** `GET /api/users/me/favorites` | `POST /api/videos/:id/favorite` | `DELETE /api/videos/:id/favorite`
* **היסטוריית צפייה:** `GET /api/users/me/history` | `POST /api/videos/:id/history`
* **Access:** Authenticated (`Any Role`)

---

## 4. מנוע המלצות ופרקים חכמים (`AI & Smart Chapters`)

### 4.1 קבלת המלצות תוכן מותאמות אישית
* **Endpoint:** `GET /api/recommendations`
* **Access:** Authenticated (מחזיר המלצות פופולריות אם המשתמש אורח)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "source": "ai",
  "recommendations": [
    {
      "reason": "מומלץ עבורך כי התעניינת בפרשת שבוע ואמונה",
      "video": {
        "_id": "65f3c4d5e6f7a8b9c0d3",
        "title": "כוחה של מילה טובה",
        "contentType": "lecture"
      }
    }
  ]
}
```

### 4.2 הפקת פרקים חכמים להרצאה (Smart Chapters)
* **Endpoint:** `POST /api/videos/:id/generate-chapters`
* **Access:** Owner of Video or `Admin`
* **Request Body:**
```json
{
  "transcriptOrNotes": "טקסט תקציר ההרצאה או נקודות מרכזיות לחלוקה לפרקים"
}
```
* **Response (`200 OK`):**
```json
{
  "success": true,
  "chapters": [
    { "startTime": 0, "title": "פתיחה וחיבור לפרשת השבוע" },
    { "startTime": 320, "title": "המשל המרכזי על אמונה וביטחון" },
    { "startTime": 780, "title": "הלכה למעשה וסיכום לחיזוק" }
  ]
}
```

---

## 5. מערכת פרסום מבוקרת וניהול (`Ads & Admin`)

### 5.1 יצירת קמפיין פרסומי
* **Endpoint:** `POST /api/campaigns`
* **Access:** Authenticated (`Advertiser` / `Admin`)
* **Request Body:**
```json
{
  "name": "יריד ספרי יהדות והתחזקות",
  "budget": 500,
  "targetCategories": ["65f..."],
  "startDate": "2026-12-10T00:00:00Z",
  "endDate": "2026-12-31T23:59:59Z",
  "ad": {
    "title": "מבצע חנוכה על ספרי מוסר ואמונה",
    "mediaUrl": "https://res.cloudinary.com/...",
    "destinationUrl": "https://example.com",
    "type": "image"
  }
}
```
* **Response (`201 Created`):** מחזיר את הקמפיין בסטטוס `"pending"` (ממתין לאישור Admin).

### 5.2 צפייה בנתוני קמפיינים של מפרסם
* **Endpoint:** `GET /api/campaigns/my`
* **Access:** Authenticated (`Advertiser`)
* **Response (`200 OK`):**
```json
{
  "success": true,
  "campaigns": [
    {
      "_id": "65f5...",
      "name": "יריד ספרי יהדות והתחזקות",
      "status": "active",
      "budget": 500,
      "spent": 85.5,
      "metrics": {
        "impressions": 1500,
        "clicks": 21,
        "ctr": 1.4
      }
    }
  ]
}
```

### 5.3 שליפת מודעה להצגה בפיד ותיעוד אירועים
* **שליפת מודעה לפיד:** `GET /api/ads/feed?category=65f...` (`Public`)
* **דיווח חשיפה או הקלקה:** `POST /api/ads/:id/events` (`Public`)
  * **Request Body:** `{ "eventType": "impression" }` או `{ "eventType": "click" }`
  * **Response (`200 OK`):** `{ "success": true }`

### 5.4 פעולות ניהול ובקרה (Admin Panel)
* **רשימת משתמשים וחסימה:** `GET /api/admin/users` | `PUT /api/admin/users/:id/block` (`Admin` only)
* **אישור / דחיית קמפיין פרסומי:** `PUT /api/admin/campaigns/:id/review` (`Admin` only)
  * **Request Body:** `{ "status": "approved" }` או `{ "status": "rejected", "reason": "תוכן לא תואם" }`
* **ניהול דיווחי קהילה:** `GET /api/admin/reports` | `PUT /api/admin/reports/:id/resolve` (`Admin` only)
