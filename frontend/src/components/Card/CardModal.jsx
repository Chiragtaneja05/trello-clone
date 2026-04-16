import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import {
  getCardById,
  updateCard,
  deleteCard,
  archiveCard,
  addLabelToCard,
  removeLabelFromCard,
  addMemberToCard,
  removeMemberFromCard,
  addChecklist,
  deleteChecklist,
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  addComment,
  getMembers,
} from "../../services/api";
import styles from "./CardModal.module.css";

const DEFAULT_MEMBER_ID = null; // No auth: pick first member as "current user"

export default function CardModal({
  cardId,
  boardLabels,
  onClose,
  onCardUpdated,
  onCardDeleted,
}) {
  const [card, setCard] = useState(null);
  const [members, setMembers] = useState([]);
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [commentText, setCommentText] = useState("");
  const [activePanel, setActivePanel] = useState(null); // 'labels' | 'members' | 'checklist' | 'date'
  const [newChecklistTitle, setNewChecklistTitle] = useState("Checklist");
  const [newItemTexts, setNewItemTexts] = useState({});
  const [addingItem, setAddingItem] = useState(null);
  const overlayRef = useRef(null);

  useEffect(() => {
    loadCard();
    getMembers().then((r) => setMembers(r.data));
  }, [cardId]);

  const loadCard = async () => {
    const { data } = await getCardById(cardId);
    setCard(data);
    setTitle(data.title);
    setDesc(data.description || "");
    setDueDate(data.due_date ? data.due_date.split("T")[0] : "");
  };

  const currentMember = members[0] || null;

  const handleSaveTitle = async () => {
    if (!title.trim()) {
      setTitle(card.title);
      setEditingTitle(false);
      return;
    }
    const { data } = await updateCard(cardId, { title });
    setCard((c) => ({ ...c, title: data.title }));
    onCardUpdated({ id: cardId, title: data.title });
    setEditingTitle(false);
  };

  const handleSaveDesc = async () => {
    await updateCard(cardId, { description: desc });
    setCard((c) => ({ ...c, description: desc }));
    onCardUpdated({ id: cardId, description: desc });
    setEditingDesc(false);
  };

  const handleSaveDate = async (val) => {
    setDueDate(val);
    await updateCard(cardId, { due_date: val || null });
    setCard((c) => ({ ...c, due_date: val || null }));
    onCardUpdated({ id: cardId, due_date: val || null });
  };

  const handleToggleLabel = async (labelId) => {
    const hasIt = card.labels.some((l) => l.id === labelId);
    if (hasIt) {
      await removeLabelFromCard(cardId, labelId);
      setCard((c) => ({
        ...c,
        labels: c.labels.filter((l) => l.id !== labelId),
      }));
      onCardUpdated({
        id: cardId,
        labels: card.labels.filter((l) => l.id !== labelId),
      });
    } else {
      await addLabelToCard(cardId, labelId);
      const newLabel = boardLabels.find((l) => l.id === labelId);
      const updated = [...card.labels, newLabel];
      setCard((c) => ({ ...c, labels: updated }));
      onCardUpdated({ id: cardId, labels: updated });
    }
  };

  const handleToggleMember = async (memberId) => {
    const hasIt = card.members.some((m) => m.id === memberId);
    if (hasIt) {
      await removeMemberFromCard(cardId, memberId);
      setCard((c) => ({
        ...c,
        members: c.members.filter((m) => m.id !== memberId),
      }));
      onCardUpdated({
        id: cardId,
        members: card.members.filter((m) => m.id !== memberId),
      });
    } else {
      await addMemberToCard(cardId, memberId);
      const newMember = members.find((m) => m.id === memberId);
      const updated = [...card.members, newMember];
      setCard((c) => ({ ...c, members: updated }));
      onCardUpdated({ id: cardId, members: updated });
    }
  };

  const handleAddChecklist = async () => {
    const { data } = await addChecklist(cardId, newChecklistTitle);
    setCard((c) => ({ ...c, checklists: [...c.checklists, data] }));
    setActivePanel(null);
    setNewChecklistTitle("Checklist");
  };

  const handleDeleteChecklist = async (checklistId) => {
    await deleteChecklist(cardId, checklistId);
    setCard((c) => ({
      ...c,
      checklists: c.checklists.filter((cl) => cl.id !== checklistId),
    }));
  };

  const handleAddItem = async (checklistId) => {
    const text = newItemTexts[checklistId] || "";
    if (!text.trim()) return;
    const { data } = await addChecklistItem(cardId, checklistId, text);
    setCard((c) => ({
      ...c,
      checklists: c.checklists.map((cl) =>
        cl.id === checklistId ? { ...cl, items: [...cl.items, data] } : cl,
      ),
    }));
    setNewItemTexts((t) => ({ ...t, [checklistId]: "" }));
    setAddingItem(null);
  };

  const handleToggleItem = async (checklistId, itemId) => {
    const { data } = await toggleChecklistItem(cardId, checklistId, itemId);
    setCard((c) => ({
      ...c,
      checklists: c.checklists.map((cl) =>
        cl.id === checklistId
          ? { ...cl, items: cl.items.map((i) => (i.id === itemId ? data : i)) }
          : cl,
      ),
    }));
  };

  const handleDeleteItem = async (checklistId, itemId) => {
    await deleteChecklistItem(cardId, checklistId, itemId);
    setCard((c) => ({
      ...c,
      checklists: c.checklists.map((cl) =>
        cl.id === checklistId
          ? { ...cl, items: cl.items.filter((i) => i.id !== itemId) }
          : cl,
      ),
    }));
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !currentMember) return;
    const { data } = await addComment(cardId, currentMember.id, commentText);
    setCard((c) => ({ ...c, comments: [data, ...c.comments] }));
    setCommentText("");
  };

  const handleDelete = async () => {
    if (!confirm("Delete this card permanently?")) return;
    await deleteCard(cardId);
    onCardDeleted(cardId);
    onClose();
  };

  const handleArchive = async () => {
    await archiveCard(cardId);
    onCardDeleted(cardId);
    onClose();
  };

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose();
  };

  if (!card)
    return (
      <div
        className={styles.overlay}
        ref={overlayRef}
        onClick={handleOverlayClick}
      >
        <div className={styles.modal}>
          <div className={styles.loading}>
            <div className={styles.spinner} />
          </div>
        </div>
      </div>
    );

  const checklistProgress = (cl) => {
    if (!cl.items.length) return 0;
    return Math.round(
      (cl.items.filter((i) => i.is_complete).length / cl.items.length) * 100,
    );
  };

  return (
    <div
      className={styles.overlay}
      ref={overlayRef}
      onClick={handleOverlayClick}
    >
      <div
        className={styles.modal}
        onClick={(e) => {
          e.stopPropagation();
          setActivePanel(null);
        }}
      >
        {/* Close button */}
        <button className={styles.closeBtn} onClick={onClose}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {/* Cover */}
        {card.cover_color && (
          <div
            className={styles.cover}
            style={{ background: card.cover_color }}
          />
        )}

        <div className={styles.body}>
          <div className={styles.main}>
            {/* Title */}
            <div className={styles.section}>
              <div className={styles.sectionIcon}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                </svg>
              </div>
              <div className={styles.sectionContent}>
                {editingTitle ? (
                  <textarea
                    className={styles.titleTextarea}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleSaveTitle}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSaveTitle();
                      }
                    }}
                    autoFocus
                    rows={2}
                  />
                ) : (
                  <h2
                    className={styles.cardTitle}
                    onClick={() => setEditingTitle(true)}
                  >
                    {card.title}
                  </h2>
                )}
                <div className={styles.listName}>
                  in list <strong>{card.list_id}</strong>
                </div>
              </div>
            </div>

            {/* Labels row */}
            {card.labels.length > 0 && (
              <div className={styles.metaRow}>
                <div className={styles.metaBlock}>
                  <div className={styles.metaLabel}>Labels</div>
                  <div className={styles.labelChips}>
                    {card.labels.map((l) => (
                      <span
                        key={l.id}
                        className={styles.labelChip}
                        style={{ background: l.color }}
                      >
                        {l.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Members + Due date row */}
            {(card.members.length > 0 || card.due_date) && (
              <div className={styles.metaRow}>
                {card.members.length > 0 && (
                  <div className={styles.metaBlock}>
                    <div className={styles.metaLabel}>Members</div>
                    <div className={styles.avatarRow}>
                      {card.members.map((m) => (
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
                  </div>
                )}
                {card.due_date && (
                  <div className={styles.metaBlock}>
                    <div className={styles.metaLabel}>Due date</div>
                    <span className={styles.dueDate}>
                      {format(new Date(card.due_date), "MMM d, yyyy")}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            <div className={styles.section}>
              <div className={styles.sectionIcon}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6M16 13H8M16 17H8" />
                </svg>
              </div>
              <div className={styles.sectionContent}>
                <div className={styles.sectionHeader}>
                  <h3>Description</h3>
                  {!editingDesc && card.description && (
                    <button
                      className={styles.editBtn}
                      onClick={() => setEditingDesc(true)}
                    >
                      Edit
                    </button>
                  )}
                </div>
                {editingDesc ? (
                  <div>
                    <textarea
                      className={styles.descTextarea}
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      placeholder="Add a more detailed description..."
                      autoFocus
                      rows={5}
                    />
                    <div className={styles.descActions}>
                      <button
                        className={styles.saveBtn}
                        onClick={handleSaveDesc}
                      >
                        Save
                      </button>
                      <button
                        className={styles.cancelBtnSm}
                        onClick={() => {
                          setDesc(card.description || "");
                          setEditingDesc(false);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`${styles.descDisplay} ${!card.description ? styles.descEmpty : ""}`}
                    onClick={() => setEditingDesc(true)}
                  >
                    {card.description || "Add a more detailed description…"}
                  </div>
                )}
              </div>
            </div>

            {/* Checklists */}
            {card.checklists.map((cl) => {
              const progress = checklistProgress(cl);
              return (
                <div key={cl.id} className={styles.section}>
                  <div className={styles.sectionIcon}>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="9 11 12 14 22 4" />
                      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                    </svg>
                  </div>
                  <div className={styles.sectionContent}>
                    <div className={styles.sectionHeader}>
                      <h3>{cl.title}</h3>
                      <button
                        className={styles.editBtn}
                        onClick={() => handleDeleteChecklist(cl.id)}
                      >
                        Delete
                      </button>
                    </div>
                    <div className={styles.progressRow}>
                      <span className={styles.progressPct}>{progress}%</span>
                      <div className={styles.progressTrack}>
                        <div
                          className={styles.progressBar}
                          style={{
                            width: `${progress}%`,
                            background:
                              progress === 100
                                ? "var(--green)"
                                : "var(--blue-primary)",
                          }}
                        />
                      </div>
                    </div>
                    <div className={styles.checkItems}>
                      {cl.items.map((item) => (
                        <div key={item.id} className={styles.checkItem}>
                          <input
                            type="checkbox"
                            checked={item.is_complete}
                            onChange={() => handleToggleItem(cl.id, item.id)}
                            className={styles.checkbox}
                          />
                          <span
                            className={`${styles.itemText} ${item.is_complete ? styles.done : ""}`}
                          >
                            {item.title}
                          </span>
                          <button
                            className={styles.deleteItemBtn}
                            onClick={() => handleDeleteItem(cl.id, item.id)}
                          >
                            <svg
                              width="11"
                              height="11"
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
                    </div>
                    {addingItem === cl.id ? (
                      <div className={styles.addItemForm}>
                        <input
                          className={styles.itemInput}
                          placeholder="Add an item..."
                          value={newItemTexts[cl.id] || ""}
                          onChange={(e) =>
                            setNewItemTexts((t) => ({
                              ...t,
                              [cl.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddItem(cl.id);
                            if (e.key === "Escape") setAddingItem(null);
                          }}
                          autoFocus
                        />
                        <div className={styles.addItemActions}>
                          <button
                            className={styles.saveBtn}
                            onClick={() => handleAddItem(cl.id)}
                          >
                            Add
                          </button>
                          <button
                            className={styles.cancelBtnSm}
                            onClick={() => setAddingItem(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        className={styles.addItemTrigger}
                        onClick={() => setAddingItem(cl.id)}
                      >
                        Add an item
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Comments */}
            <div className={styles.section}>
              <div className={styles.sectionIcon}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div className={styles.sectionContent}>
                <h3 className={styles.sectionTitle}>Activity</h3>
                {currentMember && (
                  <div className={styles.commentInput}>
                    <span
                      className={styles.commentAvatar}
                      style={{ background: currentMember.avatar_color }}
                    >
                      {currentMember.initials}
                    </span>
                    <div className={styles.commentBox}>
                      <textarea
                        placeholder="Write a comment…"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        rows={commentText ? 3 : 1}
                        className={styles.commentTextarea}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleAddComment();
                          }
                        }}
                      />
                      {commentText && (
                        <button
                          className={styles.saveBtn}
                          onClick={handleAddComment}
                        >
                          Save
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <div className={styles.commentsList}>
                  {card.comments.map((c) => (
                    <div key={c.id} className={styles.comment}>
                      <span
                        className={styles.commentAvatar}
                        style={{ background: c.avatar_color }}
                      >
                        {c.initials}
                      </span>
                      <div>
                        <div className={styles.commentMeta}>
                          <strong>{c.member_name}</strong>
                          <span className={styles.commentTime}>
                            {format(new Date(c.created_at), "MMM d, h:mm a")}
                          </span>
                        </div>
                        <div className={styles.commentText}>{c.content}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className={styles.sidebar}>
            <div className={styles.sidebarSection}>
              <div className={styles.sidebarLabel}>Add to card</div>
              <SidebarBtn
                icon="tag"
                label="Labels"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePanel((p) => (p === "labels" ? null : "labels"));
                }}
              />
              <SidebarBtn
                icon="user"
                label="Members"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePanel((p) => (p === "members" ? null : "members"));
                }}
              />
              <SidebarBtn
                icon="check"
                label="Checklist"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePanel((p) =>
                    p === "checklist" ? null : "checklist",
                  );
                }}
              />
              <SidebarBtn
                icon="clock"
                label="Due date"
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePanel((p) => (p === "date" ? null : "date"));
                }}
              />

              {/* Popover panels */}
              {activePanel === "labels" && (
                <div
                  className={styles.popover}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={styles.popoverTitle}>Labels</div>
                  {boardLabels.map((l) => {
                    const active = card.labels.some((cl) => cl.id === l.id);
                    return (
                      <button
                        key={l.id}
                        className={`${styles.labelRow} ${active ? styles.labelRowActive : ""}`}
                        onClick={() => handleToggleLabel(l.id)}
                      >
                        <span
                          className={styles.labelSwatch}
                          style={{ background: l.color }}
                        />
                        <span>{l.name}</span>
                        {active && (
                          <svg
                            className={styles.check}
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {activePanel === "members" && (
                <div
                  className={styles.popover}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={styles.popoverTitle}>Members</div>
                  {members.map((m) => {
                    const active = card.members.some((cm) => cm.id === m.id);
                    return (
                      <button
                        key={m.id}
                        className={`${styles.memberRow} ${active ? styles.memberRowActive : ""}`}
                        onClick={() => handleToggleMember(m.id)}
                      >
                        <span
                          className={styles.memberAvatarSm}
                          style={{ background: m.avatar_color }}
                        >
                          {m.initials}
                        </span>
                        <span>{m.name}</span>
                        {active && (
                          <svg
                            className={styles.check}
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {activePanel === "checklist" && (
                <div
                  className={styles.popover}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={styles.popoverTitle}>Add Checklist</div>
                  <input
                    className={styles.popoverInput}
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                    placeholder="Checklist title"
                  />
                  <button
                    className={styles.saveBtn}
                    onClick={handleAddChecklist}
                  >
                    Add
                  </button>
                </div>
              )}
              {activePanel === "date" && (
                <div
                  className={styles.popover}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={styles.popoverTitle}>Due Date</div>
                  <input
                    type="date"
                    className={styles.popoverInput}
                    value={dueDate}
                    onChange={(e) => handleSaveDate(e.target.value)}
                  />
                  {dueDate && (
                    <button
                      className={styles.cancelBtnSm}
                      onClick={() => handleSaveDate("")}
                    >
                      Remove date
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className={styles.sidebarSection}>
              <div className={styles.sidebarLabel}>Actions</div>
              <SidebarBtn
                icon="archive"
                label="Archive"
                onClick={handleArchive}
              />
              <SidebarBtn
                icon="trash"
                label="Delete"
                onClick={handleDelete}
                danger
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarBtn({ icon, label, onClick, danger }) {
  const icons = {
    tag: (
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    ),
    user: (
      <>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
    check: (
      <>
        <polyline points="9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </>
    ),
    archive: (
      <>
        <polyline points="21 8 21 21 3 21 3 8" />
        <rect x="1" y="3" width="22" height="5" />
        <line x1="10" y1="12" x2="14" y2="12" />
      </>
    ),
    trash: (
      <>
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      </>
    ),
  };
  return (
    <button
      className={`${styles.sidebarBtn} ${danger ? styles.dangerBtn : ""}`}
      onClick={onClick}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        {icons[icon]}
      </svg>
      {label}
    </button>
  );
}
