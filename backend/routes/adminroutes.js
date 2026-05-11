const express = require("express");
const router = express.Router();
const db = require("../db");

// STATS
router.get("/stats", (req,res)=>{
    db.query("SELECT COUNT(*) as students FROM users WHERE role='student'", (e,s)=>{
    db.query("SELECT COUNT(*) as companies FROM users WHERE role='company'", (e,c)=>{
    db.query("SELECT COUNT(*) as jobs FROM jobs", (e,j)=>{
        res.json({
            students:s[0].students,
            companies:c[0].companies,
            jobs:j[0].jobs
        });
    });
    });
    });
});

// STUDENTS
router.get("/students",(req,res)=>{
    db.query("SELECT * FROM users WHERE role='student'", (e,r)=>res.json(r));
});

// COMPANIES
router.get("/companies",(req,res)=>{
    db.query("SELECT * FROM users WHERE role='company'", (e,r)=>res.json(r));
});

// DELETE
router.delete("/delete/:id",(req,res)=>{
    db.query("DELETE FROM users WHERE id=?", [req.params.id], ()=>{
        res.send("Deleted");
    });
});

module.exports = router;