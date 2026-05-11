const express = require("express");
const cors = require("cors");
const cron = require("node-cron");
const db = require("./db");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");

const app = express();

// ======================
// MIDDLEWARE
// ======================
app.use(cors());
app.use(express.json());

// ======================
// STATIC FILES
// ======================
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ======================
// CREATE HTTP SERVER
// ======================
const server = http.createServer(app);

// ======================
// SOCKET.IO
// ======================
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Make io accessible in routes/controllers
app.set("io", io);

// ======================
// SOCKET CONNECTION
// ======================
io.on("connection", (socket) => {

    console.log("✅ User connected:", socket.id);

    // JOIN ROOM
    socket.on("join", (userId) => {

        console.log("📩 Join request received:", userId);

        // Prevent crash if null/undefined
        if (!userId) {
            console.log("❌ Invalid userId received");
            return;
        }

        // Convert safely to string
        const roomId = String(userId);

        socket.join(roomId);

        console.log(`✅ User joined room: ${roomId}`);
    });

    // DISCONNECT
    socket.on("disconnect", () => {
        console.log("❌ User disconnected:", socket.id);
    });

});

// ======================
// ROUTES
// ======================
app.use("/api/auth", require("./routes/authroutes"));
app.use("/api/student", require("./routes/studentroutes"));
app.use("/api/company", require("./routes/companyroutes"));
app.use("/api/admin", require("./routes/adminroutes"));

// ======================
// MAILER
// ======================
const sendEmail = require("./utils/mailer");

// ======================
// CRON JOB
// Runs every day at midnight
// ======================
cron.schedule("0 0 * * *", () => {

    console.log("🔄 Running semester update...");

    db.query(
        "SELECT * FROM users WHERE role='student'",
        (err, students) => {

            // Handle DB error
            if (err) {
                console.log("❌ Database Error:", err);
                return;
            }

            // Handle empty students
            if (!students || students.length === 0) {
                console.log("⚠ No students found");
                return;
            }

            students.forEach((student) => {

                try {

                    const oldSemester = student.semester;

                    // Calculate semester
                    const admissionDate = new Date(student.admission_date);

                    const daysPassed =
                        (new Date() - admissionDate) /
                        (1000 * 60 * 60 * 24);

                    const newSemester =
                        Math.floor(daysPassed / 180) + 1;

                    // Update semester if changed
                    if (newSemester !== oldSemester) {

                        db.query(
                            "UPDATE users SET semester=? WHERE id=?",
                            [newSemester, student.id],
                            (updateErr) => {

                                if (updateErr) {
                                    console.log(
                                        `❌ Failed updating ${student.name}`,
                                        updateErr
                                    );
                                    return;
                                }

                                console.log(
                                    `✅ Updated ${student.name} → Semester ${newSemester}`
                                );
                            }
                        );

                        // Send email
                        sendEmail(
                            student.email,
                            "Semester Updated",
                            `Hello ${student.name}, your semester is now ${newSemester}`
                        );

                    }

                    // Remove passed out students
                    if (newSemester > 8) {

                        db.query(
                            "DELETE FROM users WHERE id=?",
                            [student.id],
                            (deleteErr) => {

                                if (deleteErr) {
                                    console.log(
                                        `❌ Failed deleting ${student.name}`,
                                        deleteErr
                                    );
                                    return;
                                }

                                console.log(
                                    `🗑 Removed passed-out student: ${student.name}`
                                );
                            }
                        );
                    }

                } catch (error) {

                    console.log(
                        `❌ Error processing student ${student.name}:`,
                        error
                    );

                }

            });

        }
    );

});

// ======================
// START SERVER
// ======================
const PORT = 5000;

server.listen(PORT, () => {
    console.log(`🔥 Server running on port ${PORT}`);
    console.log("🚀 Socket.io active");
});