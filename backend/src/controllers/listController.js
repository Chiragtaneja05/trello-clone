const pool = require("../config/db");
const { v4: uuidv4 } = require("uuid");

// POST create list
const createList = async (req, res) => {
  const { board_id, title } = req.body;
  if (!board_id || !title)
    return res.status(400).json({ error: "board_id and title required" });
  const id = uuidv4();
  try {
    const [[{ maxPos }]] = await pool.query(
      "SELECT MAX(position) as maxPos FROM lists WHERE board_id = ?",
      [board_id],
    );
    const position = (maxPos ?? -1) + 1;
    await pool.query(
      "INSERT INTO lists (id, board_id, title, position) VALUES (?, ?, ?, ?)",
      [id, board_id, title, position],
    );
    const [[list]] = await pool.query("SELECT * FROM lists WHERE id = ?", [id]);
    res.status(201).json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH update list
const updateList = async (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  try {
    await pool.query("UPDATE lists SET title = ? WHERE id = ?", [title, id]);
    const [[list]] = await pool.query("SELECT * FROM lists WHERE id = ?", [id]);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE list
const deleteList = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM lists WHERE id = ?", [id]);
    res.json({ message: "List deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH reorder lists
const reorderLists = async (req, res) => {
  const { lists } = req.body; // [{ id, position }]
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const list of lists) {
      await conn.query("UPDATE lists SET position = ? WHERE id = ?", [
        list.position,
        list.id,
      ]);
    }
    await conn.commit();
    res.json({ message: "Lists reordered" });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};

module.exports = { createList, updateList, deleteList, reorderLists };
