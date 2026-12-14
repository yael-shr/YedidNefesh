import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Category from '../models/Core/Category.js';

dotenv.config();

const categories = [
  { name: 'הלכה יומית', slug: 'halacha-yomit', description: 'שיעורי הלכה למעשה', iconName: 'book' },
  { name: 'פרשת שבוע', slug: 'parashat-hashavua', description: 'שיעורים ועיונים בפרשת השבוע', iconName: 'scroll' },
  { name: 'מחשבה ומוסר', slug: 'machshava-vmusar', description: 'עיונים באמונה, מוסר ופילוסופיה יהודית', iconName: 'brain' },
  { name: 'חיזוק אישי', slug: 'chizuk-ishi', description: 'סרטוני חיזוק קצרים ומעוררי השראה', iconName: 'heart' },
  { name: 'סיפורי השגחה', slug: 'hashgacha-pratit', description: 'סיפורים אישיים והשגחה פרטית', iconName: 'sparkles' }
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('🌱 מחובר ל-MongoDB עבור הזנת קטגוריות...');
    
    await Category.deleteMany({}); // ניקוי קטגוריות קיימות
    await Category.insertMany(categories);
    
    console.log('✅ 5 קטגוריות הליבה הוזנו בהצלחה!');
    process.exit(0);
  } catch (error) {
    console.error('❌ שגיאה בהזנת קטגוריות:', error);
    process.exit(1);
  }
};

seedDB();