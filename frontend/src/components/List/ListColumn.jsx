import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createCard, updateList, deleteList } from "../../services/api";
import CardItem from "../Card/CardItem";
import styles from "./ListColumn.module.css";

export default function ListColumn({
  list,
  cards,
  boardId,
  onCardAdded,
  onCardClick,
  onListUpdated,
  onListDeleted,
  isOverlay,
}) {
  const [addingCard, setAddingCard] = useState(false);
  const [cardTitle, setCardTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [listTitle, setListTitle] = useState(list.title);
  const [showMenu, setShowMenu] = useState(false);

  const { setNodeRef: setDropRef } = useDroppable({ id: list.id });

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: list.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging && !isOverlay ? 0.4 : 1,
  };

  const handleAddCard = async () => {
    if (!cardTitle.trim()) return;
    const { data } = await createCard({
      list_id: list.id,
      board_id: boardId,
      title: cardTitle,
    });
    onCardAdded(data);
    setCardTitle("");
    setAddingCard(false);
  };

  const handleSaveTitle = async () => {
    if (!listTitle.trim() || listTitle === list.title) {
      setListTitle(list.title);
      setEditingTitle(false);
      return;
    }
    const { data } = await updateList(list.id, { title: listTitle });
    onListUpdated(data);
    setEditingTitle(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Delete list "${list.title}"?`)) return;
    await deleteList(list.id);
    onListDeleted(list.id);
  };

  return (
    <div
      className={`${styles.column} ${isOverlay ? styles.overlay : ""}`}
      ref={setNodeRef}
      style={style}
    >
      <div className={styles.header} {...attributes} {...listeners}>
        {editingTitle ? (
          <input
            className={styles.titleInput}
            value={listTitle}
            onChange={(e) => setListTitle(e.target.value)}
            onBlur={handleSaveTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSaveTitle();
              if (e.key === "Escape") {
                setListTitle(list.title);
                setEditingTitle(false);
              }
            }}
            autoFocus
          />
        ) : (
          <h2 className={styles.title} onClick={() => setEditingTitle(true)}>
            {list.title}
          </h2>
        )}

        <div className={styles.headerActions}>
          <span className={styles.count}>{cards.length}</span>
          <div className={styles.menuWrapper}>
            <button
              className={styles.menuBtn}
              onClick={() => setShowMenu(!showMenu)}
            >
              •••
            </button>
            {showMenu && (
              <div
                className={styles.menu}
                onMouseLeave={() => setShowMenu(false)}
              >
                <button
                  onMouseDown={() => {
                    setEditingTitle(true);
                    setShowMenu(false);
                  }}
                >
                  Rename
                </button>
                <button onMouseDown={handleDelete} className={styles.danger}>
                  Delete List
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={styles.cardsContainer} ref={setDropRef}>
        <SortableContext
          items={cards.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onClick={() => onCardClick(card.id)}
            />
          ))}
        </SortableContext>
      </div>

      <div className={styles.footer}>
        {addingCard ? (
          <div className={styles.addCardForm}>
            <textarea
              className={styles.cardInput}
              placeholder="Enter a title for this card..."
              value={cardTitle}
              onChange={(e) => setCardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleAddCard();
                }
                if (e.key === "Escape") setAddingCard(false);
              }}
              autoFocus
            />
            <div className={styles.addCardActions}>
              <button className={styles.addCardBtn} onClick={handleAddCard}>
                Add card
              </button>
              <button
                className={styles.cancelBtn}
                onClick={() => setAddingCard(false)}
              >
                ✕
              </button>
            </div>
          </div>
        ) : (
          <button
            className={styles.addCardTrigger}
            onClick={() => setAddingCard(true)}
          >
            <span className={styles.plusIcon}>+</span> Add a card
          </button>
        )}
      </div>
    </div>
  );
}
