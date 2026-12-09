const express = require("express");
const offerService = require("../services/offerService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");

const router = express.Router();

// API-04. Bệnh nhân chỉ thấy đề xuất của chính mình (BR-E09, BR-24).
router.get("/my-offers", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const offers = await offerService.listMyOffers({ patientId: req.user.patientId });
    res.json({ data: offers });
  } catch (error) {
    next(error);
  }
});

// API-05. Chỉ lấy đúng trường cần, không ghép ...req.body (HT-GAP-07).
router.post("/offers/:id/accept", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const appointment = await offerService.acceptOffer({
      offerId: req.params.id,
      patientId: req.user.patientId,
      type: req.body && req.body.type,
    });
    res.status(201).json({ data: appointment });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
