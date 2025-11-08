import express from "express";
import sql from "mssql/msnodesqlv8.js";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs";
import workLogRoutes from "./routes/workLogRoutes.js";
import deleteWorkLogRoutes from "./routes/deleteWorkLogRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

// 🧩 SQL Server config
const dbConfig = {
  server: "CODEWITHABDUR", // your SQL Server machine name
  database: "WorkAttendanceDB",
  options: {
    trustedConnection: true, // Windows Authentication
    trustServerCertificate: true,
  },
  driver: "msnodesqlv8",
};

// 📁 Permanent folder for images
const IMAGE_DIR = "D:/WorkComposerData"; // ✅ Local storage folder
if (!fs.existsSync(IMAGE_DIR)) fs.mkdirSync(IMAGE_DIR, { recursive: true });

// ✅ Serve images as static files (publicly accessible)
app.use("/images", express.static(IMAGE_DIR));

// 🧩 Import routes
app.use("/api/worklog", workLogRoutes);
app.use("/api/worklog/delete", deleteWorkLogRoutes);

// 📸 Multer setup (disk storage)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, IMAGE_DIR),
  filename: (req, file, cb) => {
    const empId = req.body.employeeId || "Unknown";
    const finalName = `${empId}_${file.originalname}`;
    cb(null, finalName);
  },
});
const upload = multer({ storage });

// 📤 Upload endpoint
app.post("/api/upload", upload.single("image"), async (req, res) => {
  const { employeeId, workingHours, breakHours, date } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: "Image is required" });
  }

  const imageName = req.file.filename;
  const imagePath = `/images/${imageName}`;

  // ✅ Directly store the time strings like "14:20:22" and "01:03:12"
  const workHoursValue = workingHours || "00:00:00";
  const breakHoursValue = breakHours || "00:00:00";

  try {
    const pool = await sql.connect(dbConfig);

    const request = pool.request()
      .input("EmployeeId", sql.Int, parseInt(employeeId, 10))
      .input("WorkDate", sql.Date, date)
      .input("WorkHours", sql.NVarChar(20), workHoursValue)   // ✅ changed
      .input("BreakHours", sql.NVarChar(20), breakHoursValue) // ✅ changed
      .input("ImageName", sql.NVarChar(255), imageName)
      .input("ImagePath", sql.NVarChar(500), imagePath);

    const result = await request.execute("sp_AddEmployeeWorkLog");

    try { await pool.close(); } catch {}

    res.status(200).json({
      message: "✅ Data and image saved successfully!",
      filePath: imagePath,
      result: result.recordset,
    });
  } catch (error) {
    console.error("SQL Error:", error);
    res.status(500).json({ error: error.message });
  }
});


// ✅ Connect to DB and start server
const PORT = 5000;
sql
  .connect(dbConfig)
  .then((pool) => {
    if (pool.connected) {
      console.log("✅ Connected to SQL Server successfully.");
      app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
    }
  })
  .catch((err) => {
    console.error("❌ Failed to connect to SQL Server:", err.message);
  });
