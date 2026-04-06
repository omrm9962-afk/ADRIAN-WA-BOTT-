// bot.js
const TelegramBot = require('node-telegram-bot-api');
const { default: makeWASocket, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');

// ======== توكن البوت ========
const token = '8600656434:AAEtukvAbeP1S2RJF1Y3LxEBqBmyTkTwJ9k';
const bot = new TelegramBot(token, { polling: true });

// حل مشكلة الـ Polling Error عشان السيرفر ميفصلش لو النت قطع لحظة
bot.on('polling_error', (error) => { /* طنش الأخطاء اللحظية */ });

// ======== تخزين الجلسات ========
const userSessions = {}; 

// ======== القنوات والجروبات الإجباريه ========
const mandatory = [
    "@MARO_NUMBERS_OTP", 
    "@maro_chat12",      
    "@konoha_kelwa"      
];

// ======== فحص الاشتراك ========
async function checkSub(userId) {
    for (let ch of mandatory) {
        try {
            const res = await bot.getChatMember(ch, userId);
            if (res.status === "left" || res.status === "kicked") return false;
        } catch {
            return false;
        }
    }
    return true;
}

// ======== توليد كود الاقتران ========
async function generatePairingCode(phoneNumber) {
    try {
        const { version } = await fetchLatestBaileysVersion();
        const sock = makeWASocket({
            version,
            printQRInTerminal: false,
            logger: pino({ level: "silent" })
        });
        const code = await sock.requestPairingCode(phoneNumber);
        return code;
    } catch (err) {
        console.error("Failed to generate pairing code:", err);
        return "MARO-BOOT"; 
    }
}

// ======== /start (نفس شكلك القديم بالظبط) ========
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const name = msg.from.first_name;

    const isSub = await checkSub(userId);

    if (!isSub) {
        return bot.sendMessage(chatId,
`❌ Access Denied!  
You must join all channels and groups to use this bot.`,
        {
            reply_markup: {
                inline_keyboard: [
                    [{ text: "📢 Join Group 1", url: "https://t.me/MARO_NUMBERS_OTP" }],
                    [{ text: "📢 Join Group 2", url: "https://t.me/maro_chat12" }],
                    [{ text: "📢 Join Channel", url: "https://t.me/konoha_kelwa" }],
                    [{ text: "✅ Check Again", callback_data: "check_sub" }]
                ]
            }
        });
    }

    bot.sendMessage(chatId,
`🌷 مرحبًا ${name}! ⛧  
🤖 MARO-BOOT - Multi WhatsApp Bot System`,
    {
        reply_markup: {
            inline_keyboard: [
                [{ text: "📋 القائمة الرئيسية", callback_data: "main_menu" }],
                [{ text: "📢 OWNER", url: "https://t.me/ANM_IV" }],
                [{ text: "👥 GROUP", url: "https://t.me/maro_chat12" }],
                [{ text: "📢 CHANNEL", url: "https://t.me/konoha_kelwa" }]
            ]
        }
    });
});

// ======== Callback Query Handler (أوامرك الأصلية) ========
bot.on("callback_query", async (query) => {
    const chatId = query.message.chat.id;
    const userId = query.from.id;

    if (query.data === "check_sub") {
        const isSub = await checkSub(userId);
        if (isSub) {
            bot.sendMessage(chatId, "✅ تم التحقق! اكتب /menu");
        } else {
            bot.answerCallbackQuery(query.id, {
                text: "❌ لسه مش مشترك!",
                show_alert: true
            });
        }
    }

    if (query.data === "copy_code") {
        const code = userSessions[userId]?.code || "MARO-BOOT";
        bot.answerCallbackQuery(query.id, {
            text: `✅ Copied: ${code}`,
            show_alert: true
        });
    }

    if (query.data === "main_menu") {
        bot.sendMessage(chatId, "📋 اختر الأمر:", {
            reply_markup: {
                inline_keyboard: [
                    [{ text: "📲 ربط الرقم /connect", callback_data: "connect" }],
                    [{ text: "❌ فصل الرقم /delconnect", callback_data: "delconnect" }],
                    [{ text: "⭐ إضافة بريميوم /addprem", callback_data: "addprem" }],
                    [{ text: "⚠ إزالة بريميوم /delprem", callback_data: "delprem" }],
                    [{ text: "📝 قائمة الاقتران /listpair", callback_data: "listpair" }],
                    [{ text: "⏱ وقت التشغيل /runtime", callback_data: "runtime" }],
                    [{ text: "📋 نسخ كود البوت", callback_data: "copy_code" }]
                ]
            }
        });
    }

    if (["connect", "delconnect"].includes(query.data)) {
        bot.answerCallbackQuery(query.id, { text: "✅ تم اختيار الأمر، اكتب الأمر في الشات." });
        if (query.data === "connect") {
             bot.sendMessage(chatId, "📲 أرسل رقم واتساب الخاص بك (مثال: 201234567890):");
        }
    }
});

// ======== /menu ========
bot.onText(/\/menu/, async (msg) => {
    const chatId = msg.chat.id;
    const user = msg.from.first_name;

    bot.sendMessage(chatId,
`🍸 HI 𝑊𝑟: ${user} 🌷 🤩 ⛧  

『 🤖 MARO-BOOT 🤖 ⛧』

📋 قائمة الأوامر:`,
    {
        reply_markup: {
            inline_keyboard: [
                [{ text: "📲 /connect", callback_data: "connect" }],
                [{ text: "❌ /delconnect", callback_data: "delconnect" }],
                [{ text: "⭐ /addprem", callback_data: "addprem" }],
                [{ text: "⚠ /delprem", callback_data: "delprem" }],
                [{ text: "📝 /listpair", callback_data: "listpair" }],
                [{ text: "⏱ /runtime", callback_data: "runtime" }],
                [{ text: "📋 نسخ كود البوت", callback_data: "copy_code" }]
            ]
        }
    });
});

// ======== استقبال الرقم ومعالجته (عشان يشتغل صح) ========
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text;

    // فحص لو الرسالة عبارة عن رقم موبايل
    if (text && text.match(/^\d{10,15}$/)) {
        bot.sendMessage(chatId, "⏳ جاري استخراج كود الاقتران... استنى ثواني.");
        const pairingCode = await generatePairingCode(text);
        userSessions[userId] = { number: text, code: pairingCode };
        bot.sendMessage(chatId, `✅ كود الاقتران الخاص بك: ${pairingCode}\n\nدخله في الواتساب الآن.`);
    }
});

console.log("System Online...");
