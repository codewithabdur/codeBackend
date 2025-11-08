// routes/workLogRoutes.js
import express from "express";
import sql from "mssql/msnodesqlv8.js";

const router = express.Router();

// 🧩 SQL Server config
const dbConfig = {
  server: "CODEWITHABDUR",
  database: "WorkAttendanceDB",
  options: {
    trustedConnection: true,
    trustServerCertificate: true,
  },
  driver: "msnodesqlv8",
};

// ✅ Add Employee Work Log
router.post("/addWorkLog", async (req, res) => {
  const { employeeId, workDate, workHours, breakHours, imageName, imagePath } = req.body;

  try {
    const pool = await sql.connect(dbConfig);
    const request = pool.request()
      .input("EmployeeId", sql.Int, employeeId)
      .input("WorkDate", sql.Date, workDate)
      .input("WorkHours", sql.NVarChar(20), workHours || "00:00:00")
      .input("BreakHours", sql.NVarChar(20), breakHours || "00:00:00")
      .input("ImageName", sql.NVarChar(255), imageName)
      .input("ImagePath", sql.NVarChar(500), imagePath);

    const result = await request.execute("sp_AddEmployeeWorkLog");

    try { await pool.close(); } catch {}
    res.status(200).json({
      message: "✅ Work log added successfully!",
      data: result.recordset,
    });
  } catch (error) { 
    console.error("SQL Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// ✅ Fetch Employee Work Logs
router.get("/getWorkLogs", async (req, res) => {
  const { employeeId, workDate } = req.query;

  try {
    const pool = await sql.connect(dbConfig);
    const request = pool.request()
      .input("EmployeeId", sql.Int, employeeId ? parseInt(employeeId, 10) : null)
      .input("WorkDate", sql.Date, workDate || null);

    const result = await request.execute("sp_GetEmployeeWorkLog");

    try { await pool.close(); } catch {}

    res.status(200).json({
      message: "✅ Work logs fetched successfully!",
      data: result.recordset,
    });
  } catch (error) {
    console.error("SQL Error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
