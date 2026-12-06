# YedidNefesh — מסמך אפיון סכמות מסד נתונים (MongoDB / Mongoose Schema Specification)

מסמך זה מגדיר את חוזה הנתונים (Data Contract) עבור מסד הנתונים **MongoDB** של פלטפורמת **YedidNefesh (VideoHub)**. המסמך כולל הגדרות מפורטות של סכמות Mongoose, טיפוסי נתונים, אילוצי תקינות, אינדקסים לייעול שאילתות ומניעת כפילויות, וקשרים בין ישויות.

---

## תוכן עניינים (Table of Contents)

1. [עקרונות ארכיטקטוניים ומודל הנתונים](#1-עקרונות-ארכיטקטוניים-ומודל-הנתונים)
2. [סכמות ליבה: משתמשים וערוצים (User & Channel Schemas)](#2-סכמות-ליבה-משתמשים-וערוצים)
3. [סכמות מדיה ותוכן (Video & Category Schemas)](#3-סכמות-מדיה-ותוכן)
4. [סכמות אינטראקציה חברתית (Social Interaction Schemas)](#4-סכמות-אינטראקציה-חברתית)
5. [סכמות פורום ודיונים (Forum Schemas)](#5-סכמות-פורום-ודיונים)
6. [סכמות פרסום, דיווח ובקרה (Advertising & Governance Schemas)](#6-סכמות-פרסום-דיווח-ובקרה)
7. [מטריצת קשרים ואינדקסים ייחודיים (Indexes & Relationship Matrix)](#7-מטריצת-קשרים-ואינדקסים-ייחודיים)

---

## 1. עקרונות ארכיטקטוניים ומודל הנתונים

### 1.1 הפרדת שכבת המדיה משכבת הנתונים
המערכת פועלת לפי עיקרון ארכיטקטוני של הפרדה קשיחה:
* **אחסון והזרמת קבצי וידאו**: הווידאו עצמו מאוחסן בשרתי **YouTube** (במצב Public או Unlisted) ומוזרם באמצעות נגן מוטמע (`iframe`).
* **ניהול מטא-נתונים ב-MongoDB**: מסד הנתונים מנהל אך ורק את המטא-נתונים, מזהי הווידאו של יוטיוב (`youtubeVideoId`), קישורי התמונות הממוזערות (`thumbnailUrl`), קשרים חברתיים, תגובות, פרקים חכמים (Smart Chapters), קמפיינים ונתוני ביצועים.

### 1.2 דפוסי עיצוב רוחביים ב-Mongoose
* **Timestamps**: כל הסכמות כוללות את האופציה `{ timestamps: true }`, המייצרת אוטומטית את השדות `createdAt` ו-`updatedAt`.
* **מחיקה רכה (Soft Delete)**: כל הישויות המרכזיות כוללות שדה `deletedAt: { type: Date, default: null }` המאפשר הסתרת מידע ללא אובדן נתונים או פגיעה בשלמות רפרנציאלית.
* **טיפוסי מזהים**: כל המפתחות הזרים עושים שימוש ב-`mongoose.Schema.Types.ObjectId` עם התייחסות (`ref`) לדגם המתאים.

---

## 2. סכמות ליבה: משתמשים וערוצים

### 2.1 סכמת משתמש (`User`)
רשומת המשתמש מרכזת את פרטי הזיהוי, האימות, ההרשאות (`roles`), העדפות התוכן וסטטוס החשבון.

#### שדות הסכמה

| שם השדה | טיפוס (Type) | חובה/אופציונלי | ברירת מחדל | תיאור ואילוצים |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | אוטומטי | `auto` | מזהה ייחודי למשתמש |
| `email` | `String` | **חובה** | — | כתובת דוא"ל ייחודית (`unique`, `lowercase`, `trim`) |
| `username` | `String` | **חובה** | — | שם משתמש ייחודי למערכת (`unique`, `trim`, 3-30 תווים) |
| `passwordHash` | `String` | **חובה** | — | סיסמה מוצפנת ב-bcrypt. מוגדר `select: false` למניעת שליפה |
| `displayName` | `String` | **חובה** | — | שם תצוגה ציבורי של המשתמש (`trim`) |
| `avatarUrl` | `String` | אופציונלי | ברירת מחדל | קישור לתמונת הפרופיל |
| `bio` | `String` | אופציונלי | `""` | תיאור קצר אודות המשתמש |
| `roles` | `[String]` | **חובה** | `['user']` | מערך תפקידים: `'guest'`, `'user'`, `'creator'`, `'advertiser'`, `'admin'` |
| `preferredCategories` | `[ObjectId]` | אופציונלי | `[]` | מערך מזהים של קטגוריות מועדפות (`ref: 'Category'`) |
| `isAccountBlocked` | `Boolean` | **חובה** | `false` | דגל הוראה האם החשבון חסום בגין הפרת כללים |
| `blockReasonDetails` | `String` | אופציונלי | `null` | סיבת החסימה המערכתית |
| `blockedTimestamp` | `Date` | אופציונלי | `null` | תאריך ביצוע החסימה |
| `deletedAt` | `Date` | אופציונלי | `null` | תאריך מחיקה רכה |

```javascript
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 30, trim: true },
  passwordHash: { type: String, required: true, select: false },
  displayName: { type: String, required: true, trim: true },
  avatarUrl: { type: String, default: '' },
  bio: { type: String, maxlength: 500, default: '' },
  roles: {
    type: [{ type: String, enum: ['guest', 'user', 'creator', 'advertiser', 'admin'] }],
    default: ['user']
  },
  preferredCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  isAccountBlocked: { type: Boolean, default: false, index: true },
  blockReasonDetails: { type: String, default: null },
  blockedTimestamp: { type: Date, default: null },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
```

---

### 2.2 סכמת ערוץ (`Channel`)
ערוץ התוכן של היוצר. לכל משתמש רשאי להיות ערוץ אחד בבעלותו (`ownerId` ייחודי).

```javascript
const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  name: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 50 },
  description: { type: String, maxlength: 2000, default: '' },
  avatarUrl: { type: String, default: '' },
  bannerUrl: { type: String, default: '' },
  followersCount: { type: Number, default: 0, min: 0 },
  totalViews: { type: Number, default: 0, min: 0 },
  popularityScore: { type: Number, default: 0, index: -1 },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

channelSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Channel', channelSchema);
```

---

## 3. סכמות מדיה ותוכן

### 3.1 סכמת סרטון (`Video`)
הסכמה המרכזית לניהול סרטוני הרצאה, שורטים ושיתופים קהילתיים. הסרטון מפנה ליוטיוב באמצעות `youtubeVideoId`.

```javascript
const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema({
  timestampSec: { type: Number, required: true, min: 0 },
  title: { type: String, required: true, trim: true, maxlength: 100 }
}, { _id: false });

const videoSchema = new mongoose.Schema({
  channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true, index: true },
  title: { type: String, required: true, minlength: 3, maxlength: 100, trim: true },
  description: { type: String, maxlength: 2000, default: '' },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  contentType: {
    type: String,
    enum: ['lecture', 'short', 'community_story'],
    default: 'lecture',
    index: true
  },
  speakerName: { type: String, trim: true, default: '' },
  tags: [{ type: String, maxlength: 30, trim: true }],
  youtubeUrl: { type: String, required: true, trim: true },
  youtubeVideoId: { type: String, required: true, match: /^[a-zA-Z0-9_-]{11}$/, index: true },
  thumbnailUrl: { type: String, required: true },
  durationSec: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['draft', 'published', 'hidden'], default: 'published', index: true },
  chapters: [chapterSchema],
  viewsCount: { type: Number, default: 0, min: 0 },
  likesCount: { type: Number, default: 0, min: 0 },
  commentsCount: { type: Number, default: 0, min: 0 },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

videoSchema.index({ title: 'text', description: 'text', tags: 'text', speakerName: 'text' });
videoSchema.index({ categoryId: 1, createdAt: -1 });
videoSchema.index({ status: 1, contentType: 1, createdAt: -1 });

module.exports = mongoose.model('Video', videoSchema);
```

---

### 3.2 סכמת קטגוריה (`Category`)
```javascript
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  iconName: { type: String, default: 'default-icon' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
```

---

## 4. סכמות אינטראקציה חברתית

### 4.1 סכמת תגובה (`Comment`)
```javascript
const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null, index: true },
  text: { type: String, required: true, maxlength: 1000, trim: true },
  likesCount: { type: Number, default: 0, min: 0 },
  deletedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

commentSchema.index({ videoId: 1, parentCommentId: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
```

---

### 4.2 סכמת לייק (`Like`)
```javascript
const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['video', 'comment', 'forum_post'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true }
}, { timestamps: true });

likeSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model('Like', likeSchema);
```

---

### 4.3 סכמת מעקב אחר ערוץ (`Subscription`)
```javascript
const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  followerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true, index: true }
}, { timestamps: true });

subscriptionSchema.index({ followerId: 1, channelId: 1 }, { unique: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
```

---

### 4.4 סכמת מועדפים (`Favorite`)
```javascript
const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true }
}, { timestamps: true });

favoriteSchema.index({ userId: 1, videoId: 1 }, { unique: true });
favoriteSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Favorite', favoriteSchema);
```

---

### 4.5 סכמת היסטוריית צפייה (`WatchHistory`)
```javascript
const mongoose = require('mongoose');

const watchHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
  stoppedAtSec: { type: Number, default: 0, min: 0 },
  watchedAt: { type: Date, default: Date.now }
}, { timestamps: true });

watchHistorySchema.index({ userId: 1, videoId: 1 }, { unique: true });
watchHistorySchema.index({ userId: 1, watchedAt: -1 });

module.exports = mongoose.model('WatchHistory', watchHistorySchema);
```

---

## 5. סכמות פורום ודיונים

### 5.1 סכמת נושא בפורום (`ForumTopic`)
```javascript
const mongoose = require('mongoose');

const forumTopicSchema = new mongoose.Schema({
  videoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, minlength: 3, maxlength: 150, trim: true },
  timestampSec: { type: Number, default: null },
  status: { type: String, enum: ['open', 'locked', 'hidden'], default: 'open' },
  acceptedPostId: { type: mongoose.Schema.Types.ObjectId, ref: 'ForumPost', default: null }
}, { timestamps: true });

module.exports = mongoose.model('ForumTopic', forumTopicSchema);
```

---

## 6. סכמות פרסום, דיווח ובקרה

### 6.1 סכמת קמפיין פרסומי (`Campaign`)
```javascript
const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true },
  creative: {
    headline: { type: String, required: true },
    bodyText: { type: String, required: true },
    youtubeUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    targetUrl: { type: String, required: true }
  },
  targetCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  budgetTotal: { type: Number, required: true, min: 0 },
  budgetDaily: { type: Number, required: true, min: 0 },
  spent: { type: Number, default: 0, min: 0 },
  status: { 
    type: String, 
    enum: ['draft', 'pending', 'approved', 'rejected', 'active', 'paused', 'ended'], 
    default: 'draft', 
    index: true 
  },
  rejectionReason: { type: String, default: null },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Campaign', campaignSchema);
```

---

### 6.2 סכמת מודעה (`Advertisement`)
```javascript
const mongoose = require('mongoose');

const advertisementSchema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  title: { type: String, required: true },
  adType: { type: String, enum: ['feed_banner', 'sidebar_banner'], default: 'feed_banner' },
  impressionsCount: { type: Number, default: 0 },
  clicksCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Advertisement', advertisementSchema);
```

---

### 6.3 סכמת אירוע פרסומי (`AdEvent`)
```javascript
const mongoose = require('mongoose');

const adEventSchema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  adId: { type: mongoose.Schema.Types.ObjectId, ref: 'Advertisement', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  eventType: { type: String, enum: ['impression', 'click'], required: true },
  cost: { type: Number, default: 0 }
}, { timestamps: true });

adEventSchema.index({ campaignId: 1, eventType: 1, createdAt: -1 });

module.exports = mongoose.model('AdEvent', adEventSchema);
```

---

### 6.4 סכמת דיווח תוכן (`Report`)
```javascript
const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['video', 'comment', 'channel', 'forum_topic'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: { type: String, enum: ['copyright_claim', 'spam', 'general_issue', 'other'], required: true },
  details: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'reviewed', 'actioned', 'dismissed'], default: 'pending', index: true },
  handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
```

---

## 7. מטריצת קשרים ואינדקסים ייחודיים

| שם האוסף (Collection) | אינדקס ייחודי / מורכב (Unique / Compound Index) | מטרה ומניעת שגיאות | קשרים לישויות אחרות (Refs) |
| :--- | :--- | :--- | :--- |
| **`users`** | `{ email: 1 }`, `{ username: 1 }` | מניעת כפילות בחשבונות משתמשים | `preferredCategories` -> `Category` |
| **`channels`** | `{ ownerId: 1 }`, `{ name: 1 }` | הקצאת ערוץ יחיד למשתמש ושם ערוץ ייחודי | `ownerId` -> `User` |
| **`videos`** | `{ youtubeVideoId: 1 }`, `{ categoryId: 1, createdAt: -1 }` | מניעת כפילות סרטונים ומיון מהיר | `channelId` -> `Channel`, `categoryId` -> `Category` |
| **`likes`** | `{ userId: 1, targetType: 1, targetId: 1 }` | **מניעת סימון לייק כפול** | `userId` -> `User`, `targetId` (Polymorphic) |
| **`subscriptions`**| `{ followerId: 1, channelId: 1 }` | **מניעת מעקב כפול אחר ערוץ** | `followerId` -> `User`, `channelId` -> `Channel` |
| **`favorites`** | `{ userId: 1, videoId: 1 }` | **מניעת כפילות סרטונים במועדפים** | `userId` -> `User`, `videoId` -> `Video` |
| **`watchhistories`**| `{ userId: 1, videoId: 1 }` | **עדכון נקודת עצירה (Upsert) לצפייה יחידה** | `userId` -> `User`, `videoId` -> `Video` |
| **`comments`** | `{ videoId: 1, parentCommentId: 1, createdAt: -1 }` | טעינה מהירה של תגובות ותגובות משנה | `videoId` -> `Video`, `authorId` -> `User`, `parentCommentId` -> `Comment` |
| **`campaigns`** | `{ businessId: 1, status: 1 }` | פילוח קמפיינים פעילים למפרסם | `businessId` -> `User`, `targetCategories` -> `Category` |

---
**סטטוס חוזה עבודה**: אושר ונעול לפיתוח מקביל ב-Frontend וב-Backend.
