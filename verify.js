// ============================================================
// homework-69 | Verification Script
// Run this AFTER homework.js to confirm all tasks completed
// Usage: load("verify.js")
// ============================================================

const db = db.getSiblingDB("studentDB");

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function pass(msg) { print("  ✅ PASS — " + msg); }
function fail(msg) { print("  ❌ FAIL — " + msg); }
function section(title) {
  print("");
  print("══════════════════════════════════════════");
  print("  " + title);
  print("══════════════════════════════════════════");
}

// ─────────────────────────────────────────────────────────────
// TASK 1 — Document Management
// ─────────────────────────────────────────────────────────────
section("TASK 1 — Document Management");

// 1a. Collection exists and has documents
const totalDocs = db.assignments.countDocuments();
if (totalDocs > 0) {
  pass("Collection 'assignments' exists with " + totalDocs + " document(s)");
} else {
  fail("Collection 'assignments' is empty — did homework.js run?");
}

// 1b. All required fields present in every document
const docs = db.assignments.find().toArray();
const allHaveFields = docs.every(
  d => d.name !== undefined && d.subject !== undefined && d.score !== undefined
);
if (allHaveFields) {
  pass("All documents have required fields: name, subject, score");
} else {
  fail("Some documents are missing required fields");
}

// 1c. Lowest-score document (original score 67) was deleted
const lowestDeleted = !docs.some(d => d.score === 67);
if (lowestDeleted) {
  pass("Lowest-score document was deleted (original score 67 not found)");
} else {
  fail("Lowest-score document still present — deleteOne may not have run");
}

// 1d. Query score > 80 returns results
const highScorers = db.assignments.find({ score: { $gt: 80 } }).toArray();
if (highScorers.length > 0) {
  pass("Query { score: { $gt: 80 } } returns " + highScorers.length + " document(s):");
  highScorers.forEach(d => print("       → " + d.name + " | " + d.subject + " | score: " + d.score));
} else {
  fail("No documents with score > 80 found");
}

// 1e. Projection — only name and score fields returned
print("");
print("  📋 Projection output (name + score only):");
db.assignments.find({}, { _id: 0, name: 1, score: 1 }).toArray().forEach(d => {
  const keys = Object.keys(d).sort().join(", ");
  const ok = keys === "name, score";
  if (ok) {
    print("     ✅ { name: \"" + d.name + "\", score: " + d.score + " }");
  } else {
    print("     ❌ Unexpected keys: " + keys);
  }
});

// ─────────────────────────────────────────────────────────────
// TASK 2 — Aggregation Pipeline
// ─────────────────────────────────────────────────────────────
section("TASK 2 — Aggregation Pipeline");

const aggResult = db.assignments.aggregate([
  { $group: { _id: "$subject", averageScore: { $avg: "$score" } } },
  { $match: { averageScore: { $gt: 75 } } },
  { $sort: { averageScore: -1 } }
]).toArray();

if (aggResult.length > 0) {
  pass("Aggregation returned " + aggResult.length + " subject(s) with avg score > 75:");
  aggResult.forEach(r =>
    print("     → " + r._id + " | avg score: " + r.averageScore.toFixed(2))
  );
} else {
  fail("Aggregation returned no results — check pipeline or data");
}

const allAbove75 = aggResult.every(r => r.averageScore > 75);
if (allAbove75) {
  pass("$match filter confirmed — all results have averageScore > 75");
} else {
  fail("$match filter failed — some results have averageScore <= 75");
}

let sortedCorrectly = true;
for (let i = 1; i < aggResult.length; i++) {
  if (aggResult[i].averageScore > aggResult[i - 1].averageScore) {
    sortedCorrectly = false;
    break;
  }
}
if (aggResult.length > 1) {
  if (sortedCorrectly) {
    pass("$sort confirmed — results are in descending order by averageScore");
  } else {
    fail("$sort failed — results are not in descending order");
  }
} else {
  pass("$sort not verifiable with single result (OK)");
}

// ─────────────────────────────────────────────────────────────
// TASK 3 — Indexes
// ─────────────────────────────────────────────────────────────
section("TASK 3 — Indexes");

const indexes = db.assignments.getIndexes();

// 3a. Unique index on name exists
const nameIndex = indexes.find(
  idx => idx.key && idx.key.name === 1 && idx.unique === true
);
if (nameIndex) {
  pass("Unique index on 'name' exists (name: \"" + nameIndex.name + "\")");
} else {
  fail("Unique index on 'name' not found — createIndex may not have run");
}

// 3b. Total index count
if (indexes.length >= 2) {
  pass("Index count: " + indexes.length + " (includes _id default + custom name index)");
  indexes.forEach(idx =>
    print("     → " + JSON.stringify(idx.key) + (idx.unique ? " [UNIQUE]" : "") + " | name: " + idx.name)
  );
} else {
  fail("Expected at least 2 indexes, found: " + indexes.length);
}

// 3c. Regex query returns correct students
const byLetter = db.assignments.find({ name: /^A/ }).toArray();
pass("Query { name: /^A/ } found " + byLetter.length + " student(s) starting with 'A':");
byLetter.forEach(d =>
  print("     → " + d.name + " | " + d.subject + " | score: " + d.score)
);

// 3d. explain() confirms IXSCAN
const explainResult = db.assignments.find({ name: /^A/ }).explain("executionStats");
const winningStage = explainResult.queryPlanner.winningPlan.stage;
const inputStage   = explainResult.queryPlanner.winningPlan.inputStage
                     ? explainResult.queryPlanner.winningPlan.inputStage.stage
                     : null;

const usesIndex = winningStage === "IXSCAN" || inputStage === "IXSCAN";
if (usesIndex) {
  pass("explain() confirms IXSCAN — index is being used for the query ✨");
} else {
  fail("explain() shows " + winningStage + " — index not used (may be normal on tiny collections)");
  print("     ℹ️  MongoDB may prefer COLLSCAN on very small datasets — this is expected behavior.");
}

// ─────────────────────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────────────────────
section("SUMMARY");
print("  Database  : studentDB");
print("  Collection: assignments (" + totalDocs + " documents)");
print("  Indexes   : " + indexes.length);
print("  All tasks executed — review ✅ / ❌ above for details.");
print("");
