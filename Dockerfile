# ==== Dockerfile البسيط والنهائي ====
FROM node:18-slim

# تثبيت الأدوات المطلوبة
RUN apt-get update && apt-get install -y git ffmpeg chromium unzip && apt-get clean

WORKDIR /app

# رفع كل الملفات
COPY . .

# فك الضغط وتجهيز الملفات
RUN if [ -f "bo6t1.zip" ]; then \
        unzip -o bo6t1.zip && rm bo6t1.zip; \
    fi

WORKDIR /app/bo6t1

# إزالة أي فولدر bot قديم وإنشاء الجديد
RUN rm -rf bot && mkdir -p bot

# نقل الملفات الأساسية للفولدر الجديد
COPY bot.js ./bot/
COPY wa.js ./bot/
COPY main.js ./bot/

# خطوة "الذكاء": هنمسح ملف الـ console.js لو موجود ونبدله بملف فاضي 
# عشان الكود ميضربش لو لسه فيه استدعاء (require) ليه
RUN mkdir -p ./bot/utils && \
    echo "module.exports = console;" > ./bot/utils/console.js

# تسطيب المكتبات (بما فيها التليجرام عشان لوحة التحكم)
RUN npm install chalk@4.1.2 fs-extra node-telegram-bot-api @whiskeysockets/baileys --legacy-peer-deps

# تشغيل البوت من الفولدر الجديد
CMD ["node", "bot/main.js"]
