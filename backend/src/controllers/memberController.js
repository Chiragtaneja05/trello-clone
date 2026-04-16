const pool = require("../config/db");

const getMembers = async (req, res) => {
  try {
    const [members] = await pool.query(
      "SELECT * FROM members ORDER BY name ASC",
    );
    res.json(members);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getMembers };
