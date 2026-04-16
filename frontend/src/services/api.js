import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + "/api",
});

// Boards
export const getBoards = () => api.get("/boards");
export const getBoardById = (id) => api.get(`/boards/${id}`);
export const createBoard = (data) => api.post("/boards", data);
export const updateBoard = (id, data) => api.patch(`/boards/${id}`, data);
export const deleteBoard = (id) => api.delete(`/boards/${id}`);

// Lists
export const createList = (data) => api.post("/lists", data);
export const updateList = (id, data) => api.patch(`/lists/${id}`, data);
export const deleteList = (id) => api.delete(`/lists/${id}`);
export const reorderLists = (lists) => api.patch("/lists/reorder", { lists });

// Cards
export const getCardById = (id) => api.get(`/cards/${id}`);
export const createCard = (data) => api.post("/cards", data);
export const updateCard = (id, data) => api.patch(`/cards/${id}`, data);
export const deleteCard = (id) => api.delete(`/cards/${id}`);
export const archiveCard = (id) => api.patch(`/cards/${id}/archive`);
export const moveCards = (cards) => api.patch("/cards/move", { cards });
export const searchCards = (params) => api.get("/cards/search", { params });

// Card labels
export const addLabelToCard = (cardId, labelId) =>
  api.post(`/cards/${cardId}/labels`, { label_id: labelId });
export const removeLabelFromCard = (cardId, labelId) =>
  api.delete(`/cards/${cardId}/labels/${labelId}`);

// Card members
export const addMemberToCard = (cardId, memberId) =>
  api.post(`/cards/${cardId}/members`, { member_id: memberId });
export const removeMemberFromCard = (cardId, memberId) =>
  api.delete(`/cards/${cardId}/members/${memberId}`);

// Checklists
export const addChecklist = (cardId, title) =>
  api.post(`/cards/${cardId}/checklists`, { title });
export const deleteChecklist = (cardId, checklistId) =>
  api.delete(`/cards/${cardId}/checklists/${checklistId}`);
export const addChecklistItem = (cardId, checklistId, title) =>
  api.post(`/cards/${cardId}/checklists/${checklistId}/items`, { title });
export const toggleChecklistItem = (cardId, checklistId, itemId) =>
  api.patch(
    `/cards/${cardId}/checklists/${checklistId}/items/${itemId}/toggle`,
  );
export const deleteChecklistItem = (cardId, checklistId, itemId) =>
  api.delete(`/cards/${cardId}/checklists/${checklistId}/items/${itemId}`);

// Comments
export const addComment = (cardId, memberId, content) =>
  api.post(`/cards/${cardId}/comments`, { member_id: memberId, content });

// Members
export const getMembers = () => api.get("/members");

// Labels
export const getLabelsByBoard = (boardId) =>
  api.get(`/labels/board/${boardId}`);
