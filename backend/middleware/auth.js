const jwt = require("jsonwebtoken");

const SECRET = "secretkey";

// VERIFY TOKEN
function verifyToken(req, res, next) {

    const token = req.headers["authorization"];

    if (!token) return res.status(403).send("No token provided");

    try {
        const decoded = jwt.verify(token, SECRET);

        req.user = decoded; // contains id + role

        next();

    } catch (err) {
        return res.status(401).send("Invalid token");
    }
}

// ROLE CHECK
function isStudent(req, res, next) {
    if (req.user.role !== "student") {
        return res.status(403).send("Only students allowed");
    }
    next();
}

function isCompany(req, res, next) {
    if (req.user.role !== "company") {
        return res.status(403).send("Only companies allowed");
    }
    next();
}

module.exports = { verifyToken, isStudent, isCompany };