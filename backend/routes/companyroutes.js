const express = require("express");
const router = express.Router();
const db = require("../db");

const { verifyToken, isCompany } = require("../middleware/auth");

router.post("/post-job", (req, res) => {
    const { title, company, description } = req.body;

    db.query(
        "INSERT INTO jobs (title, company, description) VALUES (?, ?, ?)",
        [title, company, description],
        (err) => {
            if (err) return res.send(err);
            res.send("Job Posted");
        }
    );
});

router.get("/download-resume/:userId", verifyToken, isCompany, (req, res) => {

    const userId = req.params.userId;

    db.query("SELECT cv, email, name FROM users WHERE id=?", [userId], (err, user) => {

        // 📧 EMAIL TO STUDENT
        sendEmail(
            user[0].email,
            "Your Resume Viewed 👀",
            `
            Hello ${user[0].name},<br>
            A company has viewed/downloaded your resume.<br>
            Stay prepared 🚀
            `
        );

        // DOWNLOAD FILE
        res.download(user[0].cv);
    });
});

module.exports = router;