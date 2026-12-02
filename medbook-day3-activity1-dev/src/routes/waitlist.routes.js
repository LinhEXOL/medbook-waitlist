const express = require("express");
const waitlistService = require("../services/waitlistService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { markFeature, featureErrorHandler } = require("../middleware/featureErrorHandler");

const router = express.Router();

// N-01: staff thêm bệnh nhân vào danh sách chờ (US-01).
router.post("/staff/waitlist", markFeature, demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.status(201).json({ data: await waitlistService.createEntry(req.body, req.user.id) });
  } catch (error) {
    next(error);
  }
});

// N-02: staff xem danh sách chờ (US-02).
router.get("/staff/waitlist", markFeature, demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({
      data: await waitlistService.listForStaff({
        status: req.query.status,
        specializationId: req.query.specializationId,
      }),
    });
  } catch (error) {
    next(error);
  }
});

router.use(featureErrorHandler);

module.exports = router;
