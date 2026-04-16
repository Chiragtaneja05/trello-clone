const express = require("express");
const router = express.Router();
const {
  getCardById,
  createCard,
  updateCard,
  deleteCard,
  archiveCard,
  moveCard,
  addLabel,
  removeLabel,
  addMember,
  removeMember,
  addChecklist,
  deleteChecklist,
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  addComment,
  searchCards,
} = require("../controllers/cardController");

router.get("/search", searchCards);
router.get("/:id", getCardById);
router.post("/", createCard);
router.patch("/move", moveCard);
router.patch("/:id", updateCard);
router.delete("/:id", deleteCard);
router.patch("/:id/archive", archiveCard);

router.post("/:id/labels", addLabel);
router.delete("/:id/labels/:label_id", removeLabel);

router.post("/:id/members", addMember);
router.delete("/:id/members/:member_id", removeMember);

router.post("/:id/checklists", addChecklist);
router.delete("/:id/checklists/:checklist_id", deleteChecklist);

router.post("/:id/checklists/:checklist_id/items", addChecklistItem);
router.patch(
  "/:id/checklists/:checklist_id/items/:item_id/toggle",
  toggleChecklistItem,
);
router.delete(
  "/:id/checklists/:checklist_id/items/:item_id",
  deleteChecklistItem,
);

router.post("/:id/comments", addComment);

module.exports = router;
