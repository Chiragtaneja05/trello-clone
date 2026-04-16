const pool = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const getLabelsByBoard = async (req, res) => {
  const { board_id } = req.params;
  try {
    const [labels] = await pool.query(
      "SELECT * FROM labels WHERE board_id = ?",
      [board_id],
    );
    res.json(labels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createLabel = async (req, res) => {
  const { board_id, name, color } = req.body;
  const id = uuidv4();
  try {
    await pool.query(
      "INSERT INTO labels (id, board_id, name, color) VALUES (?, ?, ?, ?)",
      [id, board_id, name, color],
    );
    const [[label]] = await pool.query("SELECT * FROM labels WHERE id = ?", [
      id,
    ]);
    res.status(201).json(label);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getLabelsByBoard, createLabel };
