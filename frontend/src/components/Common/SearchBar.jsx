import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { searchCards } from "../../services/api";
import styles from "./SearchBar.module.css";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await searchCards({ q: query });
        setResults(data);
        setOpen(true);
      } catch {}
      setLoading(false);
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [query]);

  const handleSelect = (card) => {
    navigate(`/board/${card.board_id}`);
    setQuery("");
    setOpen(false);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.inputWrapper}>
        <svg
          className={styles.icon}
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        <input
          className={styles.input}
          placeholder="Search for cards..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {query && (
          <button className={styles.clearBtn} onClick={() => setQuery("")}>
            ×
          </button>
        )}
      </div>

      {open && (
        <div className={styles.dropdown}>
          {loading && <div className={styles.item}>Searching...</div>}
          {!loading && results.length === 0 && (
            <div className={styles.item}>No results found for "{query}"</div>
          )}
          {results.map((card) => (
            <button
              key={card.id}
              className={styles.result}
              onMouseDown={() => handleSelect(card)}
            >
              <span className={styles.cardTitle}>{card.title}</span>
              <span className={styles.listTitle}>in {card.list_title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
