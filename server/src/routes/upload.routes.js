import { Router } from "express";
import { upload } from "../middleware/multer.config.js";
import { uploadChat } from "../controllers/upload.controller.js";

export const uploadRouter = Router();

uploadRouter.post("/upload", upload.single("file"), uploadChat);
