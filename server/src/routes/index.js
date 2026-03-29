import { Router } from "express";
import { uploadRouter } from "./upload.routes.js";
import { chatRouter } from "./chat.routes.js";

export const apiRouter = Router();

apiRouter.use(uploadRouter);
apiRouter.use(chatRouter);
