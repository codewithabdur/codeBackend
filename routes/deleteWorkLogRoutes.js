// routes/deleteWorkLogRoutes.js
import express from "express";
import sql from "mssql/msnodesqlv8.js";

const router = express.Router();

// ✅ SQL Server config (same as server.js)
const dbConfig = {
  server: "CODEWITHABDUR",
  database: "WorkAttendanceDB",
  options: {
    trustedConnection: true,
    trustServerCertificate: true,
  },
  driver: "msnodesqlv8",
};

/**
 * @route DELETE /api/deleteWorkLog/:employeeId/:workDate
 * @desc Delete work log for a specific employee on a specific date
 * @access Public
 */
router.delete("/:employeeId/:workDate", async (req, res) => {
  const { employeeId, workDate } = req.params;

  if (!employeeId || !workDate) {
    return res
      .status(400)
      .json({ success: false, message: "Employee ID and Work Date are required." });
  }

  let pool;
  try {
    pool = await sql.connect(dbConfig);
    const request = pool.request();
    request.input("EmployeeId", sql.Int, parseInt(employeeId, 10));
    request.input("WorkDate", sql.Date, workDate);

    const result = await request.execute("sp_DeleteEmployeeWorkLog");

    const record = result.recordset?.[0];
    const message = record?.Message || "✅ Work log deleted successfully.";

    res.status(200).json({
      success: true,
      message,
    });
  } catch (error) {
    console.error("SQL Delete Error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting work log.",
      error: error.message,
    });
  } finally {
    try {
      await sql.close();
    } catch {}
  }
});

export default router;
