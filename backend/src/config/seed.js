const pool = require("./db");
const { v4: uuidv4 } = require("uuid");
require("dotenv").config();

async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Members
    const members = [
      {
        id: uuidv4(),
        name: "Alice Johnson",
        email: "alice@example.com",
        avatar_color: "#0079BF",
        initials: "AJ",
      },
      {
        id: uuidv4(),
        name: "Bob Smith",
        email: "bob@example.com",
        avatar_color: "#EB5A46",
        initials: "BS",
      },
      {
        id: uuidv4(),
        name: "Carol White",
        email: "carol@example.com",
        avatar_color: "#00C2E0",
        initials: "CW",
      },
      {
        id: uuidv4(),
        name: "David Lee",
        email: "david@example.com",
        avatar_color: "#61BD4F",
        initials: "DL",
      },
    ];
    for (const m of members) {
      await conn.query(
        "INSERT IGNORE INTO members (id, name, email, avatar_color, initials) VALUES (?, ?, ?, ?, ?)",
        [m.id, m.name, m.email, m.avatar_color, m.initials],
      );
    }

    // Board
    const boardId = uuidv4();
    await conn.query(
      "INSERT IGNORE INTO boards (id, title, background) VALUES (?, ?, ?)",
      [boardId, "Product Launch Q1", "#0079BF"],
    );

    const boardId2 = uuidv4();
    await conn.query(
      "INSERT IGNORE INTO boards (id, title, background) VALUES (?, ?, ?)",
      [boardId2, "Engineering Roadmap", "#EB5A46"],
    );

    // Labels for board 1
    const labels = [
      { id: uuidv4(), board_id: boardId, name: "Bug", color: "#EB5A46" },
      { id: uuidv4(), board_id: boardId, name: "Feature", color: "#61BD4F" },
      { id: uuidv4(), board_id: boardId, name: "Design", color: "#00C2E0" },
      { id: uuidv4(), board_id: boardId, name: "Urgent", color: "#FF9F1A" },
      { id: uuidv4(), board_id: boardId, name: "Research", color: "#C377E0" },
    ];
    for (const l of labels) {
      await conn.query(
        "INSERT IGNORE INTO labels (id, board_id, name, color) VALUES (?, ?, ?, ?)",
        [l.id, l.board_id, l.name, l.color],
      );
    }

    // Lists for board 1
    const lists = [
      { id: uuidv4(), title: "Backlog", position: 0 },
      { id: uuidv4(), title: "In Progress", position: 1 },
      { id: uuidv4(), title: "Review", position: 2 },
      { id: uuidv4(), title: "Done", position: 3 },
    ];
    for (const l of lists) {
      await conn.query(
        "INSERT IGNORE INTO lists (id, board_id, title, position) VALUES (?, ?, ?, ?)",
        [l.id, boardId, l.title, l.position],
      );
    }

    // Cards for Backlog
    const backlogCards = [
      {
        id: uuidv4(),
        title: "Design new onboarding flow",
        description:
          "Redesign the user onboarding experience to improve conversion rates.",
        position: 0,
        due_date: "2025-02-15",
      },
      {
        id: uuidv4(),
        title: "Set up CI/CD pipeline",
        description:
          "Configure GitHub Actions for automated testing and deployment.",
        position: 1,
        due_date: null,
      },
      {
        id: uuidv4(),
        title: "Write API documentation",
        description: "Document all REST endpoints using Swagger/OpenAPI.",
        position: 2,
        due_date: "2025-02-20",
      },
    ];
    for (const c of backlogCards) {
      await conn.query(
        "INSERT IGNORE INTO cards (id, list_id, board_id, title, description, position, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          c.id,
          lists[0].id,
          boardId,
          c.title,
          c.description,
          c.position,
          c.due_date,
        ],
      );
    }

    // Cards for In Progress
    const inProgressCards = [
      {
        id: uuidv4(),
        title: "Implement drag and drop",
        description:
          "Add @dnd-kit for smooth drag and drop interactions on cards and lists.",
        position: 0,
        due_date: "2025-01-30",
      },
      {
        id: uuidv4(),
        title: "Fix login page bug",
        description: "Form validation not triggering on Safari browsers.",
        position: 1,
        due_date: "2025-01-28",
      },
    ];
    for (const c of inProgressCards) {
      await conn.query(
        "INSERT IGNORE INTO cards (id, list_id, board_id, title, description, position, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          c.id,
          lists[1].id,
          boardId,
          c.title,
          c.description,
          c.position,
          c.due_date,
        ],
      );
    }

    // Cards for Review
    const reviewCards = [
      {
        id: uuidv4(),
        title: "Dashboard analytics page",
        description: "New analytics dashboard with charts and KPIs.",
        position: 0,
        due_date: "2025-01-25",
      },
    ];
    for (const c of reviewCards) {
      await conn.query(
        "INSERT IGNORE INTO cards (id, list_id, board_id, title, description, position, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          c.id,
          lists[2].id,
          boardId,
          c.title,
          c.description,
          c.position,
          c.due_date,
        ],
      );
    }

    // Assign labels to some cards
    await conn.query(
      "INSERT IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)",
      [backlogCards[0].id, labels[2].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)",
      [backlogCards[1].id, labels[1].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)",
      [inProgressCards[0].id, labels[1].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)",
      [inProgressCards[1].id, labels[0].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_labels (card_id, label_id) VALUES (?, ?)",
      [inProgressCards[1].id, labels[3].id],
    );

    // Assign members to cards
    await conn.query(
      "INSERT IGNORE INTO card_members (card_id, member_id) VALUES (?, ?)",
      [backlogCards[0].id, members[2].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_members (card_id, member_id) VALUES (?, ?)",
      [inProgressCards[0].id, members[0].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_members (card_id, member_id) VALUES (?, ?)",
      [inProgressCards[0].id, members[1].id],
    );
    await conn.query(
      "INSERT IGNORE INTO card_members (card_id, member_id) VALUES (?, ?)",
      [inProgressCards[1].id, members[3].id],
    );

    // Checklist for a card
    const checklistId = uuidv4();
    await conn.query(
      "INSERT IGNORE INTO checklists (id, card_id, title) VALUES (?, ?, ?)",
      [checklistId, inProgressCards[0].id, "Implementation Steps"],
    );
    const checkItems = [
      {
        id: uuidv4(),
        title: "Install @dnd-kit packages",
        is_complete: true,
        position: 0,
      },
      {
        id: uuidv4(),
        title: "Set up DndContext provider",
        is_complete: true,
        position: 1,
      },
      {
        id: uuidv4(),
        title: "Implement list dragging",
        is_complete: false,
        position: 2,
      },
      {
        id: uuidv4(),
        title: "Implement card dragging",
        is_complete: false,
        position: 3,
      },
      {
        id: uuidv4(),
        title: "Persist order to backend",
        is_complete: false,
        position: 4,
      },
    ];
    for (const item of checkItems) {
      await conn.query(
        "INSERT IGNORE INTO checklist_items (id, checklist_id, title, is_complete, position) VALUES (?, ?, ?, ?, ?)",
        [item.id, checklistId, item.title, item.is_complete, item.position],
      );
    }

    await conn.commit();
    console.log("✅ Database seeded successfully!");
    console.log(`Board 1 ID: ${boardId}`);
    console.log(`Board 2 ID: ${boardId2}`);
  } catch (err) {
    await conn.rollback();
    console.error("❌ Seed failed:", err);
  } finally {
    conn.release();
    process.exit(0);
  }
}

seed();
