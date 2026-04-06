// 1. حل مشكلة "crypto is not defined" في نسخ نود القديمة
if (!global.crypto) {
    global.crypto = require('crypto');
}

const { 
    default: makeWASocket, 
    useMultiFileAuthState, 
    Browsers,
    fetchLatestBaileysVersion,
    DisconnectReason 
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const path = require('path');
const fs = require('fs-extra');
const http = require('http');
const chalk = require('chalk');

// --- الإعدادات ---
const myNumber = "2010xxxxxxxx"; // !!! حط رقمك هنا بالكود الدولي (مثلاً 201234567890) !!!
const port = process.env.PORT || 7860;

// 2. سيرفر وهمي عشان Hugging Face ميفصلش السبيس
http.createServer((req, res) => {
    res.write('YAMATO BOT IS RUNNING');
    res.end();
}).listen(port, () => {
    console.log(chalk.green(`✅ Server is live on port ${port}`));
});

async function startBot() {
    try {
        const sessionDir = path.join(__dirname, 'ملف_الاتصال');
        await fs.ensureDir(sessionDir);
        const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
        const { version } = await fetchLatestBaileysVersion();

        // 3. إعدادات الاتصال (تمويه المتصفح وزيادة المهلة)
        const sock = makeWASocket({
            version,
            auth: state,
            printQRInTerminal: false,
            browser: Browsers.ubuntu('Chrome'), 
            logger: pino({ level: 'silent' }),
            connectTimeoutMs: 100000, 
            defaultQueryTimeoutMs: 0,
            keepAliveIntervalMs: 30000
        });

        // 4. طلب كود الاقتران (Pairing Code) بتأخير أمان
        if (!sock.authState.creds.registered) {
            console.log(chalk.yellow("⏳ بنجهز السيرفر.. استنى 20 ثانية وهنطلب الكود..."));
            
            setTimeout(async () => {
                try {
                    const code = await sock.requestPairingCode(myNumber);
                    console.log(chalk.black.bgGreen.bold("\n" + "=".repeat(40)));
                    console.log(chalk.black.bgGreen.bold(`🔥 YOUR CODE: ${code} 🔥`));
                    console.log(chalk.black.bgGreen.bold("=".repeat(40) + "\n"));
                } catch (err) {
                    console.log(chalk.red(`✖ فشل طلب الكود: ${err.message}`));
                    if (err.message.includes('Closed')) {
                        console.log(chalk.cyan("ℹ نصيحة: امسح السبيس واعمل واحد جديد لو الرسالة دي اتكررت."));
                    }
                }
            }, 20000); 
        }

        // 5. مراقبة حالة الاتصال
        sock.ev.on('connection.update', (update) => {
            const { connection, lastDisconnect } = update;
            
            if (connection === 'connecting') {
                console.log(chalk.blue('ℹ Connecting to WhatsApp...'));
            }
            
            if (connection === 'open') {
                console.log(chalk.green.bold('✅ CONNECTED SUCCESSFULLY!'));
            }
            
            if (connection === 'close') {
                const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
                console.log(chalk.red(`⚠ Connection lost. Reconnecting: ${shouldReconnect}`));
                if (shouldReconnect) {
                    setTimeout(startBot, 15000);
                }
            }
        });

        sock.ev.on('creds.update', saveCreds);

    } catch (err) {
        console.error(chalk.red("CRITICAL ERROR: "), err);
        setTimeout(startBot, 20000);
    }
}

console.log(chalk.magenta.bold("🚀 Starting Yamato Bot Project..."));
startBot();
