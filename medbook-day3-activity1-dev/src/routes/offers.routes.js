const express = require("express");
const offerService = require("../services/offerService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { markFeature, featureErrorHandler } = require("../middleware/featureErrorHandler");

const router = express.Router();

// N-06: staff xem đề xuất theo trạng thái (US-07, US-18).
router.get("/staff/offers", markFeature, demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({
      data: await offerService.listOffersForStaff({
        status: req.query.status,
        date: req.query.date,
      }),
    });
  } catch (error) {
    next(error);
  }
});

// N-09: bệnh nhân xem đề xuất của mình (US-10, US-19).
router.get("/my-offers", markFeature, demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    res.json({
      data: await offerService.listMyOffers({
        patientId: req.user.patientId,
        status: req.query.status,
      }),
    });
  } catch (error) {
    next(error);
  }
});

// N-10: bệnh nhân chấp nhận đề xuất (US-11).
router.post(
  "/my-offers/:id/accept",
  markFeature,
  demoAuth,
  requireRole("patient"),
  async (req, res, next) => {
    try {
      res.json({
        data: await offerService.acceptOffer({
          offerId: req.params.id,
          patientId: req.user.patientId,
          type: req.body.type,
        }),
      });
    } catch (error) {
      next(error);
    }
  },
);

// N-11: bệnh nhân từ chối đề xuất (US-12).
router.post(
  "/my-offers/:id/decline",
  markFeature,
  demoAuth,
  requireRole("patient"),
  async (req, res, next) => {
    try {
      res.json({
        data: await offerService.declineOffer({
          offerId: req.params.id,
          patientId: req.user.patientId,
        }),
      });
    } catch (error) {
      next(error);
    }
  },
);

router.use(featureErrorHandler);

module.exports = router;
