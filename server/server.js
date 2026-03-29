import "dotenv/config";
import express from "express";
import cors from "cors";
import { apiRouter } from "./src/routes/index.js";

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) => {
  res.send("Server running");
});

app.use(apiRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === "LIMIT_FILE_SIZE") {
    res.status(400).json({ error: "File too large" });
    return;
  }
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  res.status(status).json({
    error: err.message || "Internal server error",
  });
});

const port = 5000;
app.listen(port, () => {
  console.log("Server running on port 5000");
});
