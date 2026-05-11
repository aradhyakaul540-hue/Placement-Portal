const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "placementportaluit@gmail.com",       // 👈 your email
        pass: "pbitjwlvbjczspkl"          // 👈 app password (NOT normal password)
    }
});

function sendSemesterUpdateEmail(to, name, semester) {
    const mailOptions = {
        from: "Placement Portal",
        to: to,
        subject: "Semester Updated 🎓",
        html: `
            <h3>Hello ${name},</h3>
            <p>Your semester has been updated to <b>Semester ${semester}</b>.</p>
            <p>Keep improving your profile and apply for jobs 🚀</p>
        `
    };

    transporter.sendMail(mailOptions, (err, info) => {
        if (err) console.log(err);
        else console.log("Email sent: " + info.response);
    });
}

function sendEmail(to, subject, html) {
    transporter.sendMail({
        from: "Placement Portal",
        to,
        subject,
        html
    });
}

module.exports = sendSemesterUpdateEmail;