import multer from "multer";

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      file.mimetype === "text/plain" ||
      file.originalname.toLowerCase().endsWith(".txt");
    if (!ok) {
      cb(new Error("Only .txt files are allowed"));
      return;
    }
    cb(null, true);
  },
});
