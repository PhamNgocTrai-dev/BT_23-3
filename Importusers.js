const crypto = require('crypto');
const nodemailer = require('nodemailer');
const mongoose = require('mongoose');

require('./app');

const User = require('./schemas/users');
const Role = require('./schemas/roles');

const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    auth: {
        user: "bef5b2abf4152f",
        pass: "4ecce26a68245a"
    }
});

function generatePassword() {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const symbols = '!@#$%^&*';
    const all = upper + lower + digits + symbols;
    let password =
        upper[Math.floor(Math.random() * upper.length)] +
        lower[Math.floor(Math.random() * lower.length)] +
        digits[Math.floor(Math.random() * digits.length)] +
        symbols[Math.floor(Math.random() * symbols.length)];
    for (let i = 4; i < 16; i++) {
        password += all[Math.floor(Math.random() * all.length)];
    }
    return password.split('').sort(() => Math.random() - 0.5).join('');
}

async function sendWelcomeMail(to, username, rawPassword) {
    await transporter.sendMail({
        from: 'admin@heha.com',
        to: to,
        subject: "Tai khoan cua ban da duoc tao",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; border: 1px solid #ddd; border-radius: 10px; padding: 20px;">
                <h2 style="color: #2d3436; text-align: center;">Chao mung thanh vien moi!</h2>
                <p>Xin chao <strong>${username}</strong>,</p>
                <p>Tai khoan cua ban da duoc tao thanh cong.</p>
                <div style="background: #f1f2f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <p style="margin: 5px 0;"><strong>Username:</strong> ${username}</p>
                    <p style="margin: 5px 0;"><strong>Email:</strong> ${to}</p>
                    <p style="margin: 5px 0;"><strong>Mat khau:</strong> <span style="color: #d63031; font-family: monospace; font-size: 1.1em;">${rawPassword}</span></p>
                </div>
                <p style="color: #e67e22; font-weight: bold;">Vui long doi mat khau sau khi dang nhap lan dau.</p>
            </div>
        `
    });
}

const usersData = Array.from({ length: 99 }, (_, i) => {
    const num = String(i + 1).padStart(2, '0');
    return { username: `user${num}`, email: `user${num}@haha.com` };
});

async function main() {
    if (mongoose.connection.readyState !== 1) {
        console.log('Cho MongoDB ket noi...');
        await new Promise((resolve) => mongoose.connection.once('connected', resolve));
    }
    console.log('MongoDB da ket noi\n');

    let userRole = await Role.findOne({ isDeleted: false });
    if (!userRole) {
        console.error('Khong tim thay role nao!');
        process.exit(1);
    }
    console.log(`Dung role: ${userRole.name} (${userRole._id})\n`);

    let successCount = 0, skipCount = 0, errorCount = 0;

    for (const userData of usersData) {
        try {
            const existing = await User.findOne({
                $or: [{ username: userData.username }, { email: userData.email }]
            });

            if (existing) {
                console.log(`Bo qua: ${userData.username} (da ton tai)`);
                skipCount++;
                continue;
            }

            const rawPassword = generatePassword();

            const newUser = new User({
                username: userData.username,
                password: rawPassword,
                email: userData.email,
                role: userRole._id,
                status: true,
                fullName: '',
                avatarUrl: 'https://i.sstatic.net/l60Hf.png'
            });
            await newUser.save();

            try {
                await sendWelcomeMail(userData.email, userData.username, rawPassword);
                console.log(`OK: ${userData.username} - email da gui`);
            } catch (mailErr) {
                console.log(`OK: ${userData.username} - tao OK | Loi email: ${mailErr.message}`);
            }

            successCount++;
        } catch (err) {
            console.log(`LOI ${userData.username}: ${err.message}`);
            errorCount++;
        }
    }

    console.log(`\n=== KET QUA ===`);
    console.log(`Thanh cong: ${successCount}`);
    console.log(`Bo qua    : ${skipCount}`);
    console.log(`Loi       : ${errorCount}`);

    process.exit(0);
}

setImmediate(main);