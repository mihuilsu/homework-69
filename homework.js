// ============================================================
// homework-69 | MongoDB Shell Practice
// Author: mihuilsu
// Topics: CRUD operations, Aggregation pipelines, Indexes
// ============================================================

// ─────────────────────────────────────────────────────────────
// TASK 1 — Basic MongoDB Shell Document Management
// ─────────────────────────────────────────────────────────────

// Step 1: Switch to (create) the studentDB database
// Note: `use studentDB` is a shell-only command and cannot be used inside load().
// db.getSiblingDB() is the programmatic equivalent — fully supported in scripts.
const db = db.getSiblingDB("studentDB");

// Step 2: Create the assignments collection and insert five documents
// Each document contains: name, subject, and score fields
db.assignments.insertMany([
  { name: "Alice Johnson",  subject: "Mathematics", score: 92 },
  { name: "Bob Smith",      subject: "Physics",     score: 78 },
  { name: "Carol White",    subject: "Mathematics", score: 85 },
  { name: "David Brown",    subject: "Chemistry",   score: 67 },
  { name: "Eva Martinez",   subject: "Physics",     score: 88 }
]);

// Step 3: Find all documents where score is greater than 80
db.assignments.find({ score: { $gt: 80 } });

// Step 4: Update one document — increase score by 5 for a student with score < 85
// $inc atomically increments the field; updateOne applies to the first match only
db.assignments.updateOne(
  { score: { $lt: 85 } },
  { $inc: { score: 5 } }
);

// Step 5: Delete the document with the lowest score
// Sort ascending by score, limit to one, extract the _id, then delete
const lowestScoreDoc = db.assignments
  .find()
  .sort({ score: 1 })
  .limit(1)
  .toArray()[0];

db.assignments.deleteOne({ _id: lowestScoreDoc._id });

// Step 6: Find all documents using projection — return only name and score
// { _id: 0 } explicitly hides the default _id field
db.assignments.find(
  {},
  { _id: 0, name: 1, score: 1 }
);

// ─────────────────────────────────────────────────────────────
// TASK 2 — Aggregation Pipeline
// ─────────────────────────────────────────────────────────────

// Stage 1 ($group): group documents by subject and compute average score
// Stage 2 ($match): keep only subjects where the average score exceeds 75
// Stage 3 ($sort):  present results in descending order for readability
db.assignments.aggregate([
  {
    $group: {
      _id: "$subject",
      averageScore: { $avg: "$score" }
    }
  },
  {
    $match: {
      averageScore: { $gt: 75 }
    }
  },
  {
    $sort: { averageScore: -1 }
  }
]);

// ─────────────────────────────────────────────────────────────
// TASK 3 — Indexes
// ─────────────────────────────────────────────────────────────

// Step 1: Analyze query performance BEFORE creating the index (COLLSCAN expected)
db.assignments.find({ name: /^A/ }).explain("executionStats");

// Step 2: Create a unique index on the name field to prevent duplicate student names
// unique: true enforces uniqueness at the database level
db.assignments.createIndex(
  { name: 1 },
  { unique: true, name: "idx_name_unique" }
);

// Step 3: Search for students whose name starts with the letter 'A'
// MongoDB will now use the idx_name_unique index via an IXSCAN
db.assignments.find({ name: /^A/ });

// Step 4: Analyze query performance AFTER creating the index (IXSCAN expected)
// Compare executionTimeMillisEstimate and totalDocsExamined across both explains
db.assignments.find({ name: /^A/ }).explain("executionStats");

// Step 5: List all indexes on the collection to confirm creation
db.assignments.getIndexes();