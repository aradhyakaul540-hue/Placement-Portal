const express = require("express");
const router = express.Router();
const db = require("../db");
const fs = require("fs");

const {
    uploadPhoto,
    uploadCV,
    uploadCert
}  = require("../middleware/upload");

const { verifyToken, isStudent, isCompany } = require("../middleware/auth");

// ✅ ONLY ONE TIME HERE
const sendEmail = require("../utils/mailer");


// ================= UPLOADS =================

// Upload Photo
router.post("/upload-photo", uploadPhoto.single("photo"), (req, res) => {
    db.query(
        "UPDATE users SET photo=? WHERE id=?",
        [req.file.path, req.body.user_id],
        () => res.send("Photo Uploaded")
    );
});

// Upload CV
router.post("/upload-cv", uploadCV.single("cv"), (req, res) => {
    db.query(
        "UPDATE users SET cv=? WHERE id=?",
        [req.file.path, req.body.user_id],
        () => res.send("CV Uploaded")
    );
});

// Upload Certificate
router.post("/upload-cert", uploadCert.single("certificate"), (req, res) => {
    db.query(
        "INSERT INTO certificates (user_id, file_path) VALUES (?, ?)",
        [req.body.user_id, req.file.path],
        () => res.send("Certificate Uploaded")
    );
});


// ================= PROFILE =================

// Get profile by ID
router.get("/profile/:id", (req, res) => {
    db.query("SELECT * FROM users WHERE id=?", [req.params.id], (err, result) => {
        res.json(result[0]);
    });
});

// Secure profile
router.get("/profile", verifyToken, isStudent, (req, res) => {
    db.query(
        "SELECT * FROM users WHERE id=?",
        [req.user.id],
        (err, result) => res.json(result[0])
    );
});


// ================= SKILLS =================

router.post("/skills", (req, res) => {
    db.query(
        "UPDATE users SET skills=? WHERE id=?",
        [req.body.skills, req.body.user_id],
        () => res.send("Skills Saved")
    );
});


// ================= APPLY JOB (WITH EMAIL) =================

router.post("/apply", verifyToken, isStudent, (req, res) => {

    const io = req.app.get("io"); // ✅ correct place

    const user_id = req.user.id;
    const { job_id } = req.body;

    db.query(
        "INSERT INTO applications (user_id, job_id) VALUES (?, ?)",
        [user_id, job_id],
        () => {

            db.query("SELECT email, name FROM users WHERE id=?", [user_id], (err, user) => {

                db.query("SELECT title FROM jobs WHERE id=?", [job_id], (err, job) => {

                    // 📧 EMAIL
                    sendEmail(
                        user[0].email,
                        "Job Application Submitted",
                        `Hello ${user[0].name}, you applied for <b>${job[0].title}</b> 🚀`
                    );

                    // 🔔 REALTIME NOTIFICATION
                    io.to(user_id.toString()).emit(
                        "notification",
                        "Applied Successfully 🚀"
                    );

                    res.send("Applied + Email + Notification");
                });
            });
        }
    );
});

// ================= SHORTLIST =================

router.post("/shortlist", verifyToken, isCompany, (req, res) => {

    const { application_id } = req.body;

    db.query(
        "UPDATE applications SET status='Shortlisted' WHERE id=?",
        [application_id],
        () => {

            db.query(`
                SELECT users.email, users.name, jobs.title 
                FROM applications
                JOIN users ON applications.user_id = users.id
                JOIN jobs ON applications.job_id = jobs.id
                WHERE applications.id=?
            `, [application_id], (err, result) => {

                const data = result[0];

                sendEmail(
                    data.email,
                    "Shortlisted 🎉",
                    `
                    Hello ${data.name},<br>
                    You are shortlisted for <b>${data.title}</b> 🚀
                    `
                );

                res.send("Shortlisted + Email Sent");
            });
        }
    );
});

// ✅ GET ALL JOBS
router.get("/jobs", (req, res) => {

    db.query("SELECT * FROM jobs", (err, result) => {

        if (err) return res.status(500).send(err);

        res.json(result);
    });

});

router.post("/send-message", (req,res)=>{

    const io = req.app.get("io"); // ✅ add this

    const {sender,receiver,message}=req.body;

    db.query(
        "INSERT INTO messages (sender_id,receiver_id,message) VALUES (?,?,?)",
        [sender,receiver,message]
    );

    io.to(receiver.toString()).emit("newMessage", message);

    res.send("Message Sent");
});

const pdf = require("pdf-parse");

router.post("/upload-cv", uploadCV.single("cv"), async (req,res)=>{

    const data = await pdf(fs.readFileSync(req.file.path));

    let extractedSkills = data.text.match(/Java|Python|React|Node/gi);

    db.query(
        "UPDATE users SET skills=? WHERE id=?",
        [extractedSkills.join(","), req.user.id]
    );

    res.send("CV Parsed + Skills Added 🚀");
});


module.exports = router;