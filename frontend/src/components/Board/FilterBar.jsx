import { useState, useEffect } from "react";
import { getMembers } from "../../services/api";
import styles from "./FilterBar.module.css";

export default function FilterBar({ labels, filters, onFiltersChange }) {
  const [members, setMembers] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    getMembers().then((r) => setMembers(r.data));
  }, []);

  const active = filters.labelId || filters.memberId || filters.due;

  const clear = () => onFiltersChange({ labelId: "", memberId: "", due: "" });

  return (
    <div className={styles.bar}>
      <button
        className={`${styles.filterBtn} ${open ? styles.active : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
        Filters
        {active && <span className={styles.badge} />}
      </button>
      {active && (
        <button className={styles.clearBtn} onClick={clear}>
          Clear all
        </button>
      )}

      {open && (
        <div className={styles.panel}>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Labels</div>
            <div className={styles.chips}>
              {labels.map((l) => (
                <button
                  key={l.id}
                  className={`${styles.chip} ${filters.labelId === l.id ? styles.chipActive : ""}`}
                  style={{ "--chip-color": l.color }}
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      labelId: filters.labelId === l.id ? "" : l.id,
                    })
                  }
                >
                  <span
                    className={styles.dot}
                    style={{ background: l.color }}
                  />
                  {l.name}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Members</div>
            <div className={styles.chips}>
              {members.map((m) => (
                <button
                  key={m.id}
                  className={`${styles.chip} ${filters.memberId === m.id ? styles.chipActive : ""}`}
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      memberId: filters.memberId === m.id ? "" : m.id,
                    })
                  }
                >
                  <span
                    className={styles.avatar}
                    style={{ background: m.avatar_color }}
                  >
                    {m.initials}
                  </span>
                  {m.name}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Due Date</div>
            <div className={styles.chips}>
              {["overdue", "today"].map((d) => (
                <button
                  key={d}
                  className={`${styles.chip} ${filters.due === d ? styles.chipActive : ""}`}
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      due: filters.due === d ? "" : d,
                    })
                  }
                >
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
