const express = require("express");
const router = express.Router();
const {
  getLabelsByBoard,
  createLabel,
} = require("../controllers/labelController");
router.get("/board/:board_id", getLabelsByBoard);
router.post("/", createLabel);
module.exports = router;
