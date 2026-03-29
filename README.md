# 🍃 homework-69 — MongoDB Shell Fundamentals

<div align="center">

![MongoDB](https://img.shields.io/badge/MongoDB-8.x-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Shell](https://img.shields.io/badge/Mongo_Shell-mongosh-00ED64?style=for-the-badge&logo=mongodb&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Status](https://img.shields.io/badge/Status-Completed-4CAF50?style=for-the-badge)
![Author](https://img.shields.io/badge/Author-mihuilsu-6366f1?style=for-the-badge&logo=github&logoColor=white)

**A practical deep-dive into MongoDB Shell — from document CRUD to aggregation pipelines and index optimization.**

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Learning Goals](#-learning-goals)
- [Task Breakdown](#-task-breakdown)
  - [Task 1 — Document Management](#task-1--document-management)
  - [Task 2 — Aggregation Pipeline](#task-2--aggregation-pipeline)
  - [Task 3 — Indexes](#task-3--indexes)
- [How to Run](#-how-to-run)
- [Verification](#-verification)
- [Key Concepts](#-key-concepts)
- [Project Structure](#-project-structure)

---

## 🌿 Overview

This homework explores **MongoDB Shell (mongosh)** basics across three focused tasks: managing documents with full CRUD, building multi-stage aggregation pipelines, and optimizing query performance with indexes.

All operations target a `studentDB` database with an `assignments` collection holding student grade records.

---

## 🎯 Learning Goals

| Goal | Covered By |
|------|------------|
| Create databases and collections | Task 1 |
| Insert, query, update, delete documents | Task 1 |
| Use projection to shape query results | Task 1 |
| Build aggregation pipelines (`$group`, `$match`, `$sort`) | Task 2 |
| Compute grouped averages with `$avg` | Task 2 |
| Create unique indexes | Task 3 |
| Analyze query performance with `explain()` | Task 3 |
| Understand COLLSCAN vs IXSCAN | Task 3 |

---

## 📚 Task Breakdown

### Task 1 — Document Management

**Goal:** Master fundamental Mongo Shell operations for document lifecycle management.

#### 1. Create the database and collection

```js
// use studentDB is shell-only; getSiblingDB() works inside scripts too
const db = db.getSiblingDB("studentDB");
```

MongoDB creates `studentDB` lazily — it materializes on the first write.

#### 2. Insert five student documents

```js
db.assignments.insertMany([
  { name: "Alice Johnson",  subject: "Mathematics", score: 92 },
  { name: "Bob Smith",      subject: "Physics",     score: 78 },
  { name: "Carol White",    subject: "Mathematics", score: 85 },
  { name: "David Brown",    subject: "Chemistry",   score: 67 },
  { name: "Eva Martinez",   subject: "Physics",     score: 88 }
]);
```

#### 3. Query — scores above 80

```js
db.assignments.find({ score: { $gt: 80 } });
```

#### 4. Update — increment score by 5 for first student with score < 85

```js
db.assignments.updateOne(
  { score: { $lt: 85 } },
  { $inc: { score: 5 } }
);
```

> `$inc` performs an **atomic** increment — no read-modify-write race condition.

#### 5. Delete — remove the student with the lowest score

```js
const lowestScoreDoc = db.assignments
  .find()
  .sort({ score: 1 })
  .limit(1)
  .toArray()[0];

db.assignments.deleteOne({ _id: lowestScoreDoc._id });
```

#### 6. Projection — only name and score

```js
db.assignments.find({}, { _id: 0, name: 1, score: 1 });
```

---

### Task 2 — Aggregation Pipeline

**Goal:** Analyze data using MongoDB's aggregation framework.

```js
db.assignments.aggregate([
  {
    // Stage 1: group by subject, compute average score
    $group: {
      _id: "$subject",
      averageScore: { $avg: "$score" }
    }
  },
  {
    // Stage 2: keep only subjects with average > 75
    $match: {
      averageScore: { $gt: 75 }
    }
  },
  {
    // Stage 3: sort descending for readability
    $sort: { averageScore: -1 }
  }
]);
```

**Pipeline stages:**

```
documents ──► $group (avg per subject) ──► $match (avg > 75) ──► $sort ──► result
```

---

### Task 3 — Indexes

**Goal:** Understand how indexes speed up queries and enforce data integrity.

#### Before index — baseline performance

```js
// Expected: COLLSCAN — scans every document
db.assignments.find({ name: /^A/ }).explain("executionStats");
```

#### Create a unique index on `name`

```js
db.assignments.createIndex(
  { name: 1 },
  { unique: true, name: "idx_name_unique" }
);
```

> `unique: true` prevents duplicate student names at the database level — no application-side guard needed.

#### Search using the index

```js
db.assignments.find({ name: /^A/ });
```

#### After index — compare performance

```js
// Expected: IXSCAN — skips non-matching documents entirely
db.assignments.find({ name: /^A/ }).explain("executionStats");
```

**Key metrics to compare in `explain()` output:**

| Metric | COLLSCAN | IXSCAN |
|--------|----------|--------|
| `winningPlan.stage` | `COLLSCAN` | `IXSCAN` |
| `totalDocsExamined` | all documents | only matches |
| `executionTimeMillisEstimate` | higher | lower |

---

## 🚀 How to Run

**Prerequisites:** MongoDB 8+ installed locally, or a running MongoDB Atlas cluster.

**1. Start mongosh inside the project folder**

```bash
cd homework-69
mongosh
```

**2. Load and execute the main script**

```js
load("homework.js")
```

**3. Run the verification script to confirm all tasks passed**

```js
load("verify.js")
```

> To reset and re-run from scratch:
> ```js
> db.getSiblingDB("studentDB").assignments.drop()
> load("homework.js")
> load("verify.js")
> ```

---

## ✅ Verification

The project ships with `verify.js` — an automated check script that validates every task requirement and prints a clear ✅ / ❌ result for each check.

**Expected output:**

```
══════════════════════════════════════════
  TASK 1 — Document Management
══════════════════════════════════════════
  ✅ PASS — Collection 'assignments' exists
  ✅ PASS — At least 4 documents present (1 was deleted as required)
  ✅ PASS — All documents have required fields: name, subject, score
  ✅ PASS — Query { score: { $gt: 80 } } returns results
  ✅ PASS — Lowest-score document was deleted (no score < 67 remains)
  ✅ PASS — Projection returns only name and score (no _id, no subject)

══════════════════════════════════════════
  TASK 2 — Aggregation Pipeline
══════════════════════════════════════════
  ✅ PASS — Aggregation pipeline executed and returned results
  ✅ PASS — $match filter works — all results have averageScore > 75
  ✅ PASS — Results are sorted by averageScore descending

══════════════════════════════════════════
  TASK 3 — Indexes
══════════════════════════════════════════
  ✅ PASS — Unique index on 'name' field exists (name: idx_name_unique)
  ✅ PASS — Collection has 2 indexes (default _id + custom name index)
  ✅ PASS — Unique constraint enforced — duplicate name insert was rejected
  ✅ PASS — explain() confirms IXSCAN — index is being used for name queries
```

**What each check covers:**

| Check | Task | What it validates |
|-------|------|-------------------|
| Collection exists | 1 | `assignments` collection was created |
| Document count ≥ 4 | 1 | `insertMany` ran and `deleteOne` removed exactly one |
| Required fields present | 1 | Every document has `name`, `subject`, `score` |
| `score > 80` query | 1 | Comparison operator returns correct results |
| Lowest doc deleted | 1 | No document with score below the original minimum remains |
| Projection shape | 1 | Only `name` and `score` returned — `_id` and `subject` excluded |
| Pipeline runs | 2 | Aggregation executes without error |
| `$match` post-group | 2 | All returned subjects have `averageScore > 75` |
| `$sort` order | 2 | Results are descending by `averageScore` |
| Unique index exists | 3 | `createIndex({ name: 1 }, { unique: true })` was called |
| Uniqueness enforced | 3 | Duplicate insert throws `E11000` duplicate key error |
| IXSCAN confirmed | 3 | `explain()` shows index scan, not full collection scan |

---

## 💡 Key Concepts

| Concept | Description |
|---------|-------------|
| `insertMany()` | Bulk-insert an array of documents in a single round-trip |
| `$gt`, `$lt` | Comparison query operators |
| `$inc` | Atomic field increment operator |
| `sort().limit()` | Cursor chaining for targeted document selection |
| Projection `{field: 1}` | Include-only projection; `{field: 0}` to exclude |
| `$group` + `$avg` | Aggregation — group documents and compute average |
| `$match` (post-group) | Filter on computed aggregation fields |
| Unique Index | Enforces field uniqueness at the storage engine level |
| `explain("executionStats")` | Reveals query plan and performance metrics |
| COLLSCAN vs IXSCAN | Full collection scan vs index-backed scan |
| `getSiblingDB()` | JS-compatible alternative to `use <db>` for script files |

---

## 📁 Project Structure

```
homework-69/
├── homework.js   # All MongoDB Shell commands — tasks 1, 2, and 3
├── verify.js     # Automated verification script — checks all task requirements
└── README.md     # This file
```

---

<div align="center">

Made with 🍃 by [mihuilsu](https://github.com/mihuilsu) · Hillel IT School

![MongoDB](https://img.shields.io/badge/Keep_learning-MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)

</div>
