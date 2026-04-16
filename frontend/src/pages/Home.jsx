import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getBoards, createBoard, deleteBoard } from "../services/api";
import styles from "./Home.module.css";

const BG_COLORS = [
  "#0079BF",
  "#EB5A46",
  "#61BD4F",
  "#FF9F1A",
  "#C377E0",
  "#00C2E0",
  "#344563",
  "#B04632",
];

export default function Home() {
  const [boards, setBoards] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBg, setNewBg] = useState(BG_COLORS[0]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getBoards()
      .then((r) => {
        setBoards(r.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const { data } = await createBoard({ title: newTitle, background: newBg });
    setBoards((prev) => [data, ...prev]);
    setNewTitle("");
    setShowCreate(false);
    navigate(`/board/${data.id}`);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!confirm("Delete this board?")) return;
    await deleteBoard(id);
    setBoards((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className={styles.page}>
      {/* New Hero Section */}
      <section className={styles.heroSection}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            TaskFlow helps teams move work forward.
          </h1>
          <p className={styles.heroSubtitle}>
            Collaborate, manage projects, and reach new productivity peaks. From
            high-rises to the home office, the way your team works is
            unique—accomplish it all with TaskFlow.
          </p>
        </div>
      </section>

      <div className={styles.container}>
        <header className={styles.header}>
          <h2 className={styles.sectionTitle}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.sectionIcon}
            >
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            Your Boards
          </h2>
        </header>

        <div className={styles.grid}>
          {boards.map((board) => (
            <div
              key={board.id}
              className={styles.boardCard}
              style={{ background: board.background }}
              onClick={() => navigate(`/board/${board.id}`)}
            >
              <div className={styles.cardOverlay} />
              <span className={styles.boardTitle}>{board.title}</span>
              <button
                className={styles.deleteBtn}
                onClick={(e) => handleDelete(e, board.id)}
                title="Delete board"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}

          {showCreate ? (
            <div className={styles.createForm} style={{ background: newBg }}>
              <div className={styles.cardOverlay} />
              <input
                className={styles.titleInput}
                placeholder="Enter board title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                autoFocus
              />
              <div className={styles.colorPicker}>
                {BG_COLORS.map((c) => (
                  <button
                    key={c}
                    className={`${styles.colorDot} ${newBg === c ? styles.selected : ""}`}
                    style={{ background: c }}
                    onClick={() => setNewBg(c)}
                  />
                ))}
              </div>
              <div className={styles.formActions}>
                <button className={styles.createBtn} onClick={handleCreate}>
                  Create
                </button>
                <button
                  className={styles.cancelBtn}
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              className={styles.addBoard}
              onClick={() => setShowCreate(true)}
            >
              <div className={styles.addBoardContent}>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>Create new board</span>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
