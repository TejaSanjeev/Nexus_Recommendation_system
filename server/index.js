import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const { default: contentRoutes } = await import("./routes/content.js");
const { default: recommendRoutes } = await import("./routes/recommend.js");

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.use("/api/content", contentRoutes);
app.use("/api/recommend", recommendRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log("Nexus server ready on", PORT);
});
