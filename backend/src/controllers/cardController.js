const pool = require("../config/db");
const { v4: uuidv4 } = require("uuid");

// GET card detail with checklists, comments, labels, members
const getCardById = async (req, res) => {
  const { id } = req.params;
  try {
    const [[card]] = await pool.query("SELECT * FROM cards WHERE id = ?", [id]);
    if (!card) return res.status(404).json({ error: "Card not found" });

    const [labels] = await pool.query(
      "SELECT l.* FROM labels l JOIN card_labels cl ON cl.label_id = l.id WHERE cl.card_id = ?",
      [id],
    );
    const [members] = await pool.query(
      "SELECT m.* FROM members m JOIN card_members cm ON cm.member_id = m.id WHERE cm.card_id = ?",
      [id],
    );
    const [checklists] = await pool.query(
      "SELECT * FROM checklists WHERE card_id = ?",
      [id],
    );
    for (const cl of checklists) {
      const [items] = await pool.query(
        "SELECT * FROM checklist_items WHERE checklist_id = ? ORDER BY position ASC",
        [cl.id],
      );
      cl.items = items;
    }
    const [comments] = await pool.query(
      `SELECT c.*, m.name as member_name, m.initials, m.avatar_color 
       FROM comments c JOIN members m ON m.id = c.member_id 
       WHERE c.card_id = ? ORDER BY c.created_at DESC`,
      [id],
    );

    res.json({ ...card, labels, members, checklists, comments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create card
const createCard = async (req, res) => {
  const { list_id, board_id, title } = req.body;
  if (!list_id || !board_id || !title)
    return res
      .status(400)
      .json({ error: "list_id, board_id, and title required" });
  const id = uuidv4();
  try {
    const [[{ maxPos }]] = await pool.query(
      "SELECT MAX(position) as maxPos FROM cards WHERE list_id = ?",
      [list_id],
    );
    const position = (maxPos ?? -1) + 1;
    await pool.query(
      "INSERT INTO cards (id, list_id, board_id, title, position) VALUES (?, ?, ?, ?, ?)",
      [id, list_id, board_id, title, position],
    );
    const [[card]] = await pool.query("SELECT * FROM cards WHERE id = ?", [id]);
    res.status(201).json({ ...card, labels: [], members: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH update card
const updateCard = async (req, res) => {
  const { id } = req.params;
  const { title, description, due_date, cover_color } = req.body;
  try {
    await pool.query(
      "UPDATE cards SET title = COALESCE(?, title), description = COALESCE(?, description), due_date = ?, cover_color = COALESCE(?, cover_color) WHERE id = ?",
      [
        title,
        description,
        due_date !== undefined ? due_date : null,
        cover_color,
        id,
      ],
    );
    const [[card]] = await pool.query("SELECT * FROM cards WHERE id = ?", [id]);
    res.json(card);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE card
const deleteCard = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM cards WHERE id = ?", [id]);
    res.json({ message: "Card deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH archive card
const archiveCard = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("UPDATE cards SET is_archived = TRUE WHERE id = ?", [id]);
    res.json({ message: "Card archived" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH move card (change list + position)
const moveCard = async (req, res) => {
  const { cards } = req.body; // [{ id, list_id, position }]
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const card of cards) {
      await conn.query(
        "UPDATE cards SET list_id = ?, position = ? WHERE id = ?",
        [card.list_id, card.position, card.id],
      );
    }
    await conn.commit();
    res.json({ message: "Cards moved" });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};

// POST add label to card
const addLabel = async (req, res) => {
  const { id } = req.params;
  const { label_id } = req.body;
  try {
    await pool.query(
      "INSERT IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)",
      [id, label_id],
    );
    res.json({ message: "Label added" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE remove label from card
const removeLabel = async (req, res) => {
  const { id, label_id } = req.params;
  try {
    await pool.query(
      "DELETE FROM card_labels WHERE card_id = ? AND label_id = ?",
      [id, label_id],
    );
    res.json({ message: "Label removed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST assign member
const addMember = async (req, res) => {
  const { id } = req.params;
  const { member_id } = req.body;
  try {
    await pool.query(
      "INSERT IGNORE INTO card_members (card_id, member_id) VALUES (?, ?)",
      [id, member_id],
    );
    res.json({ message: "Member assigned" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE remove member
const removeMember = async (req, res) => {
  const { id, member_id } = req.params;
  try {
    await pool.query(
      "DELETE FROM card_members WHERE card_id = ? AND member_id = ?",
      [id, member_id],
    );
    res.json({ message: "Member removed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST add checklist
const addChecklist = async (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  const clId = uuidv4();
  try {
    await pool.query(
      "INSERT INTO checklists (id, card_id, title) VALUES (?, ?, ?)",
      [clId, id, title || "Checklist"],
    );
    const [[checklist]] = await pool.query(
      "SELECT * FROM checklists WHERE id = ?",
      [clId],
    );
    res.status(201).json({ ...checklist, items: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE checklist
const deleteChecklist = async (req, res) => {
  const { checklist_id } = req.params;
  try {
    await pool.query("DELETE FROM checklists WHERE id = ?", [checklist_id]);
    res.json({ message: "Checklist deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST add checklist item
const addChecklistItem = async (req, res) => {
  const { checklist_id } = req.params;
  const { title } = req.body;
  const itemId = uuidv4();
  try {
    const [[{ maxPos }]] = await pool.query(
      "SELECT MAX(position) as maxPos FROM checklist_items WHERE checklist_id = ?",
      [checklist_id],
    );
    const position = (maxPos ?? -1) + 1;
    await pool.query(
      "INSERT INTO checklist_items (id, checklist_id, title, position) VALUES (?, ?, ?, ?)",
      [itemId, checklist_id, title, position],
    );
    const [[item]] = await pool.query(
      "SELECT * FROM checklist_items WHERE id = ?",
      [itemId],
    );
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH toggle checklist item
const toggleChecklistItem = async (req, res) => {
  const { item_id } = req.params;
  try {
    await pool.query(
      "UPDATE checklist_items SET is_complete = NOT is_complete WHERE id = ?",
      [item_id],
    );
    const [[item]] = await pool.query(
      "SELECT * FROM checklist_items WHERE id = ?",
      [item_id],
    );
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE checklist item
const deleteChecklistItem = async (req, res) => {
  const { item_id } = req.params;
  try {
    await pool.query("DELETE FROM checklist_items WHERE id = ?", [item_id]);
    res.json({ message: "Item deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST add comment
const addComment = async (req, res) => {
  const { id } = req.params;
  const { member_id, content } = req.body;
  const commentId = uuidv4();
  try {
    await pool.query(
      "INSERT INTO comments (id, card_id, member_id, content) VALUES (?, ?, ?, ?)",
      [commentId, id, member_id, content],
    );
    const [[comment]] = await pool.query(
      `SELECT c.*, m.name as member_name, m.initials, m.avatar_color 
       FROM comments c JOIN members m ON m.id = c.member_id WHERE c.id = ?`,
      [commentId],
    );
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET search cards
const searchCards = async (req, res) => {
  const { q, board_id, label_id, member_id, due } = req.query;
  try {
    let sql = `SELECT c.*, l.title as list_title FROM cards c JOIN lists l ON l.id = c.list_id WHERE c.is_archived = FALSE`;
    const params = [];

    if (board_id) {
      sql += " AND c.board_id = ?";
      params.push(board_id);
    }
    if (q) {
      sql += " AND c.title LIKE ?";
      params.push(`%${q}%`);
    }
    if (label_id) {
      sql +=
        " AND EXISTS (SELECT 1 FROM card_labels cl WHERE cl.card_id = c.id AND cl.label_id = ?)";
      params.push(label_id);
    }
    if (member_id) {
      sql +=
        " AND EXISTS (SELECT 1 FROM card_members cm WHERE cm.card_id = c.id AND cm.member_id = ?)";
      params.push(member_id);
    }
    if (due === "overdue") {
      sql += " AND c.due_date < CURDATE()";
    }
    if (due === "today") {
      sql += " AND c.due_date = CURDATE()";
    }

    const [cards] = await pool.query(sql, params);
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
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
};
