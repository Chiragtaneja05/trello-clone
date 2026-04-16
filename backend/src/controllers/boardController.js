const pool = require("../config/db");
const { v4: uuidv4 } = require("uuid");

// GET all boards
const getBoards = async (req, res) => {
  try {
    const [boards] = await pool.query(
      "SELECT * FROM boards ORDER BY created_at DESC",
    );
    res.json(boards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET single board with lists + cards
const getBoardById = async (req, res) => {
  const { id } = req.params;
  try {
    const [[board]] = await pool.query("SELECT * FROM boards WHERE id = ?", [
      id,
    ]);
    if (!board) return res.status(404).json({ error: "Board not found" });

    const [lists] = await pool.query(
      "SELECT * FROM lists WHERE board_id = ? AND is_archived = FALSE ORDER BY position ASC",
      [id],
    );

    const [cards] = await pool.query(
      `SELECT c.*, 
        GROUP_CONCAT(DISTINCT CONCAT(l.id, ':::', l.name, ':::', l.color) ORDER BY l.name SEPARATOR '|||') AS labels_raw,
        GROUP_CONCAT(DISTINCT CONCAT(m.id, ':::', m.name, ':::', m.initials, ':::', m.avatar_color) ORDER BY m.name SEPARATOR '|||') AS members_raw
      FROM cards c
      LEFT JOIN card_labels cl ON cl.card_id = c.id
      LEFT JOIN labels l ON l.id = cl.label_id
      LEFT JOIN card_members cm ON cm.card_id = c.id
      LEFT JOIN members m ON m.id = cm.member_id
      WHERE c.board_id = ? AND c.is_archived = FALSE
      GROUP BY c.id
      ORDER BY c.position ASC`,
      [id],
    );

    const parseRaw = (raw, fields) => {
      if (!raw) return [];
      return raw.split("|||").map((item) => {
        const parts = item.split(":::");
        return fields.reduce((obj, f, i) => {
          obj[f] = parts[i];
          return obj;
        }, {});
      });
    };

    const parsedCards = cards.map((card) => ({
      ...card,
      labels: parseRaw(card.labels_raw, ["id", "name", "color"]),
      members: parseRaw(card.members_raw, [
        "id",
        "name",
        "initials",
        "avatar_color",
      ]),
    }));

    const [labels] = await pool.query(
      "SELECT * FROM labels WHERE board_id = ?",
      [id],
    );

    res.json({ ...board, lists, cards: parsedCards, labels });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create board
const createBoard = async (req, res) => {
  const { title, background } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });
  const id = uuidv4();
  try {
    await pool.query(
      "INSERT INTO boards (id, title, background) VALUES (?, ?, ?)",
      [id, title, background || "#0079BF"],
    );
    const [[board]] = await pool.query("SELECT * FROM boards WHERE id = ?", [
      id,
    ]);

    // Create default labels for new board
    const defaultLabels = [
      { color: "#EB5A46", name: "Bug" },
      { color: "#61BD4F", name: "Feature" },
      { color: "#00C2E0", name: "Design" },
      { color: "#FF9F1A", name: "Urgent" },
      { color: "#C377E0", name: "Research" },
    ];
    for (const l of defaultLabels) {
      await pool.query(
        "INSERT INTO labels (id, board_id, name, color) VALUES (?, ?, ?, ?)",
        [uuidv4(), id, l.name, l.color],
      );
    }

    res.status(201).json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH update board
const updateBoard = async (req, res) => {
  const { id } = req.params;
  const { title, background } = req.body;
  try {
    await pool.query(
      "UPDATE boards SET title = COALESCE(?, title), background = COALESCE(?, background) WHERE id = ?",
      [title, background, id],
    );
    const [[board]] = await pool.query("SELECT * FROM boards WHERE id = ?", [
      id,
    ]);
    res.json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE board
const deleteBoard = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM boards WHERE id = ?", [id]);
    res.json({ message: "Board deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getBoards,
  getBoardById,
  createBoard,
  updateBoard,
  deleteBoard,
};
