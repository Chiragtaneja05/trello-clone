import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  getBoardById,
  reorderLists,
  moveCards,
  createList,
} from "../services/api";
import BoardHeader from "../components/Board/BoardHeader";
import ListColumn from "../components/List/ListColumn";
import CardItem from "../components/Card/CardItem";
import CardModal from "../components/Card/CardModal";
import FilterBar from "../components/Board/FilterBar";
import styles from "./BoardPage.module.css";

export default function BoardPage() {
  const { id } = useParams();
  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [cards, setCards] = useState([]);
  const [labels, setLabels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);
  const [activeList, setActiveList] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [filters, setFilters] = useState({
    labelId: "",
    memberId: "",
    due: "",
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const loadBoard = useCallback(async () => {
    try {
      const { data } = await getBoardById(id);
      setBoard(data);
      setLists(data.lists || []);
      setCards(data.cards || []);
      setLabels(data.labels || []);
    } catch (err) {
      console.error("Failed to load board:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const getCardsForList = (listId) => {
    let filtered = cards.filter((c) => c.list_id === listId);
    if (filters.labelId)
      filtered = filtered.filter((c) =>
        c.labels?.some((l) => l.id === filters.labelId),
      );
    if (filters.memberId)
      filtered = filtered.filter((c) =>
        c.members?.some((m) => m.id === filters.memberId),
      );
    if (filters.due === "overdue")
      filtered = filtered.filter(
        (c) => c.due_date && new Date(c.due_date) < new Date(),
      );
    if (filters.due === "today")
      filtered = filtered.filter(
        (c) =>
          c.due_date &&
          new Date(c.due_date).toDateString() === new Date().toDateString(),
      );

    return filtered.sort((a, b) => a.position - b.position);
  };

  const handleDragStart = ({ active }) => {
    const card = cards.find((c) => c.id === active.id);
    if (card) {
      setActiveCard(card);
      return;
    }
    const list = lists.find((l) => l.id === active.id);
    if (list) setActiveList(list);
  };

  const handleDragOver = ({ active, over }) => {
    if (!over) return;
    const activeId = active.id;
    const overId = over.id;

    const activeCardObj = cards.find((c) => c.id === activeId);
    if (!activeCardObj) return;

    const overCard = cards.find((c) => c.id === overId);
    const overList = lists.find((l) => l.id === overId);

    const targetListId = overCard
      ? overCard.list_id
      : overList
        ? overList.id
        : null;

    if (targetListId && activeCardObj.list_id !== targetListId) {
      setCards((prev) => {
        return prev.map((c) =>
          c.id === activeId ? { ...c, list_id: targetListId } : c,
        );
      });
    }
  };

  const handleDragEnd = async ({ active, over }) => {
    const activeId = active.id;
    const overId = over?.id;

    setActiveCard(null);
    setActiveList(null);

    if (!over || activeId === overId) return;

    if (lists.some((l) => l.id === activeId)) {
      const oldIdx = lists.findIndex((l) => l.id === activeId);
      const newIdx = lists.findIndex((l) => l.id === overId);
      const newLists = arrayMove(lists, oldIdx, newIdx).map((l, i) => ({
        ...l,
        position: i,
      }));
      setLists(newLists);
      await reorderLists(
        newLists.map((l) => ({ id: l.id, position: l.position })),
      );
      return;
    }

    const draggedCard = cards.find((c) => c.id === activeId);
    if (!draggedCard) return;

    const overCard = cards.find((c) => c.id === overId);
    const overList = lists.find((l) => l.id === overId);
    const targetListId = overCard
      ? overCard.list_id
      : overList
        ? overList.id
        : draggedCard.list_id;

    setCards((prev) => {
      const listCards = prev
        .filter((c) => c.list_id === targetListId)
        .sort((a, b) => a.position - b.position);
      const otherCards = prev.filter(
        (c) => c.list_id !== targetListId && c.id !== activeId,
      );

      const oldIndex = listCards.findIndex((c) => c.id === activeId);
      const newIndex = overCard
        ? listCards.findIndex((c) => c.id === overId)
        : listCards.length;

      let newOrder;
      if (oldIndex !== -1) {
        newOrder = arrayMove(listCards, oldIndex, newIndex);
      } else {
        newOrder = [...listCards];
        newOrder.splice(newIndex, 0, { ...draggedCard, list_id: targetListId });
      }

      const finalized = newOrder.map((c, i) => ({ ...c, position: i }));

      moveCards(
        finalized.map((c) => ({
          id: c.id,
          list_id: c.list_id,
          position: c.position,
        })),
      );

      return [...otherCards, ...finalized];
    });
  };

  const onCardAdded = (card) => setCards((prev) => [...prev, card]);
  const onCardUpdated = (updated) =>
    setCards((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)),
    );
  const onCardDeleted = (cardId) =>
    setCards((prev) => prev.filter((c) => c.id !== cardId));
  const onListAdded = (list) => setLists((prev) => [...prev, list]);
  const onListUpdated = (updated) =>
    setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  const onListDeleted = (listId) => {
    setLists((prev) => prev.filter((l) => l.id !== listId));
    setCards((prev) => prev.filter((c) => c.list_id !== listId));
  };

  if (loading)
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
      </div>
    );
  if (!board) return <div className={styles.loading}>Board not found</div>;

  return (
    <div className={styles.page}>
      <div
        className={styles.bgLayer}
        style={{ background: board.background }}
      />
      <div className={styles.contentWrapper}>
        <BoardHeader board={board} onBoardUpdated={setBoard} />
        <FilterBar
          labels={labels}
          filters={filters}
          onFiltersChange={setFilters}
          boardId={id}
        />

        <div className={styles.boardContent}>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className={styles.lists}>
              <SortableContext
                items={lists.map((l) => l.id)}
                strategy={horizontalListSortingStrategy}
              >
                {lists.map((list) => (
                  <ListColumn
                    key={list.id}
                    list={list}
                    cards={getCardsForList(list.id)}
                    boardId={id}
                    onCardAdded={onCardAdded}
                    onCardClick={setSelectedCardId}
                    onListUpdated={onListUpdated}
                    onListDeleted={onListDeleted}
                  />
                ))}
              </SortableContext>
              <AddListButton boardId={id} onListAdded={onListAdded} />
            </div>

            <DragOverlay
              dropAnimation={{
                sideEffects: defaultDropAnimationSideEffects({
                  styles: { active: { opacity: "0.5" } },
                }),
              }}
            >
              {activeCard && (
                <div className={styles.cardDragOverlay}>
                  <CardItem card={activeCard} isOverlay />
                </div>
              )}
              {activeList && (
                <div className={styles.listDragOverlay}>
                  <ListColumn
                    list={activeList}
                    cards={getCardsForList(activeList.id)}
                    isOverlay
                  />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </div>
      </div>

      {selectedCardId && (
        <CardModal
          cardId={selectedCardId}
          boardLabels={labels}
          onClose={() => setSelectedCardId(null)}
          onCardUpdated={onCardUpdated}
          onCardDeleted={onCardDeleted}
        />
      )}
    </div>
  );
}

function AddListButton({ boardId, onListAdded }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");

  const handleAdd = async () => {
    if (!title.trim()) return;
    try {
      const { data } = await createList({ board_id: boardId, title });
      onListAdded(data);
      setTitle("");
      setAdding(false);
    } catch (err) {
      console.error("Error creating list", err);
    }
  };

  if (adding) {
    return (
      <div className={styles.addListForm}>
        <input
          className={styles.addListInput}
          placeholder="Enter list title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAdd();
            if (e.key === "Escape") setAdding(false);
          }}
          autoFocus
        />
        <div className={styles.addListActions}>
          <button className={styles.addListBtn} onClick={handleAdd}>
            Add list
          </button>
          <button className={styles.cancelBtn} onClick={() => setAdding(false)}>
            ✕
          </button>
        </div>
      </div>
    );
  }

  return (
    <button className={styles.addListTrigger} onClick={() => setAdding(true)}>
      <span className={styles.plusIcon}>+</span> Add another list
    </button>
  );
}
