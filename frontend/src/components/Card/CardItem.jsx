import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { format, isPast, isToday } from "date-fns";
import styles from "./CardItem.module.css";

export default function CardItem({ card, onClick, isOverlay }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    disabled: isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0 : 1,
  };

  const hasChecklist = card.checklist_total > 0;
  const isOverdue =
    card.due_date &&
    isPast(new Date(card.due_date)) &&
    !isToday(new Date(card.due_date));
  const isDueToday = card.due_date && isToday(new Date(card.due_date));

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${styles.card} ${isOverlay ? styles.overlay : ""}`}
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      {card.cover_color && (
        <div
          className={styles.cover}
          style={{ background: card.cover_color }}
        />
      )}

      {card.labels?.length > 0 && (
        <div className={styles.labels}>
          {card.labels.map((l) => (
            <span
              key={l.id}
              className={styles.label}
              style={{ background: l.color }}
              title={l.name}
            />
          ))}
        </div>
      )}

      <div className={styles.title}>{card.title}</div>

      <div className={styles.footer}>
        {card.due_date && (
          <span
            className={`${styles.badge} ${isOverdue ? styles.overdue : ""} ${isDueToday ? styles.dueToday : ""}`}
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            {format(new Date(card.due_date), "MMM d")}
          </span>
        )}
        {card.description && (
          <span className={styles.iconBadge} title="Has description">
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
            </svg>
          </span>
        )}
        {card.members?.length > 0 && (
          <div className={styles.members}>
            {card.members.slice(0, 3).map((m) => (
              <span
                key={m.id}
                className={styles.memberAvatar}
                style={{ background: m.avatar_color }}
                title={m.name}
              >
                {m.initials}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
