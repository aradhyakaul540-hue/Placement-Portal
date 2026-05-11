const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const SECRET = "secretkey";


// ================= REGISTER =================
router.post("/register", async (req, res) => {

    const {
        name, username, password, dob,
        branch, year, mobile, email, role
    } = req.body;

    const hashed = await bcrypt.hash(password, 10);

    const admission_date = new Date();

    // ✅ OTP + EXPIRY
    const otp = Math.floor(100000 + Math.random() * 900000);
    const otp_expiry = new Date(Date.now() + 5 * 60 * 1000);

         console.log("Sending OTP to:", email);
         console.log("OTP:", otp);

    const sendEmail = require("../utils/mailer");

    db.query(
        `INSERT INTO users 
        (name, username, password, dob, branch, year, mobile, email, role, admission_date, semester, otp, otp_expiry) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, username, hashed, dob, branch, year, mobile, email, role, admission_date, 1, otp, otp_expiry],
        (err) => {

            if (err) return res.status(500).send(err);

            sendEmail(
                email,
                "OTP Verification",
                `Your OTP is <b>${otp}</b>`
            );

            res.send("OTP sent to email");
        }
    );
});


// ================= LOGIN =================
router.post("/login", (req, res) => {

    const { username, password } = req.body;

    db.query(
        "SELECT * FROM users WHERE username = ?",
        [username],
        async (err, result) => {

            if (err) return res.send(err);

            if (result.length === 0)
                return res.send("User not found");

            const user = result[0];

            if (!user.verified)
                return res.status(403).send("Verify OTP first");

            const match = await bcrypt.compare(password, user.password);

            if (!match)
                return res.send("Wrong password");

            const token = jwt.sign(
                { id: user.id, role: user.role },
                SECRET,
                { expiresIn: "1d" }
            );

            res.json({
                token,
                role: user.role,
                userId: user.id
            });
        }
    );
});


// ================= VERIFY OTP =================
router.post("/verify-otp", (req, res) => {

    const { email, otp } = req.body;

    db.query(
        "SELECT * FROM users WHERE email=? AND otp=? AND otp_expiry > NOW()",
        [email, otp],
        (err, result) => {

            if (result.length > 0) {

                db.query(
                    "UPDATE users SET verified=1 WHERE email=?",
                    [email]
                );

                res.send("OTP Verified ✅");

            } else {
                res.status(400).send("Invalid or Expired OTP ❌");
            }
        }
    );
});


// ================= FORGOT PASSWORD =================
router.post("/forgot-password", (req, res) => {

    const { email } = req.body;

    const token = Math.random().toString(36).substring(2);

    const sendEmail = require("../utils/mailer");

    db.query(
        "UPDATE users SET reset_token=? WHERE email=?",
        [token, email],
        () => {

            const link = `http://localhost:5500/reset.html?token=${token}`;

            sendEmail(
                email,
                "Reset Password",
                `Click here:<br><a href="${link}">Reset Password</a>`
            );

            res.send("Reset link sent");
        }
    );
});


// ================= RESET PASSWORD =================
router.post("/reset-password", async (req, res) => {

    const { token, password } = req.body;

    const hashed = await bcrypt.hash(password, 10);

    db.query(
        "UPDATE users SET password=?, reset_token=NULL WHERE reset_token=?",
        [hashed, token],
        () => res.send("Password reset successful")
    );
});

module.exports = router;