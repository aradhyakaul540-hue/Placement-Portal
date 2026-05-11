const multer = require("multer");

// PHOTO
const photoStorage = multer.diskStorage({
    destination: "uploads/photos",
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

// CV
const cvStorage = multer.diskStorage({
    destination: "uploads/cvs",
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

// CERTIFICATE
const certStorage = multer.diskStorage({
    destination: "uploads/certificates",
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

module.exports = {
    uploadPhoto: multer({ storage: photoStorage }),
    uploadCV: multer({ storage: cvStorage }),
    uploadCert: multer({ storage: certStorage })
};