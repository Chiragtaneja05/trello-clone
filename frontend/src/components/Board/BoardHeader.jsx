import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateBoard } from "../../services/api";
import styles from "./BoardHeader.module.css";

export default function BoardHeader({ board, onBoardUpdated }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(board.title);
  const navigate = useNavigate();

  const handleSave = async () => {
    if (!title.trim()) {
      setTitle(board.title);
      setEditing(false);
      return;
    }
    const { data } = await updateBoard(board.id, { title });
    onBoardUpdated(data);
    setEditing(false);
  };

  return (
    <div className={styles.header}>
      {editing ? (
        <input
          className={styles.titleInput}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") {
              setTitle(board.title);
              setEditing(false);
            }
          }}
          autoFocus
        />
      ) : (
        <h1 className={styles.title} onClick={() => setEditing(true)}>
          {board.title}
        </h1>
      )}
      <button className={styles.homeBtn} onClick={() => navigate("/")}>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
        All Boards
      </button>
    </div>
  );
}
