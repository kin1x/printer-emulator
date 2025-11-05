import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { mkdirSync } from "node:fs";

export class PrintQueue {
  db;

  constructor(dbPath = "print_queue.db") {
    const fullPath = path.resolve(dbPath);
    mkdirSync(path.dirname(fullPath), { recursive: true });
    this.db = new DatabaseSync(fullPath);
    this.#init();
  }

  #init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS print_jobs (
        id TEXT PRIMARY KEY,
        message TEXT NOT NULL,
        template TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL,
        printed_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_status ON print_jobs(status);
      CREATE INDEX IF NOT EXISTS idx_created_at ON print_jobs(created_at);
    `);
    console.log("Database initialized");
  }

  addJob(message, template = null) {
    const stmt = this.db.prepare(`
      INSERT INTO print_jobs 
      (id, message, template, status, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const id = randomUUID();
    const now = new Date().toISOString();

    stmt.run(id, message, template, "pending", now);
    console.log(`Added job ${id}`);
    return id;
  }

  addBulkJobs(messages, template = null) {
    const stmt = this.db.prepare(`
      INSERT INTO print_jobs 
      (id, message, template, status, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const ids = [];

    this.db.exec("BEGIN TRANSACTION");
    try {
      for (const message of messages) {
        const id = randomUUID();
        stmt.run(id, message, template, "pending", new Date().toISOString());
        ids.push(id);
      }
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }

    console.log(`Added ${ids.length} bulk jobs`);
    return ids;
  }

  getPendingJobs(limit = 100) {
    return this.db
      .prepare(
        `
      SELECT * FROM print_jobs 
      WHERE status = 'pending'
      ORDER BY created_at ASC
      LIMIT ?
    `
      )
      .all(limit);
  }

  markJobAsPrinted(id) {
    this.db
      .prepare(
        `
      UPDATE print_jobs
      SET status = 'printed', printed_at = ?
      WHERE id = ?
    `
      )
      .run(new Date().toISOString(), id);

    console.log(`Marked job ${id} as printed`);
  }

  getLastPrinted() {
    return this.db
      .prepare(
        `
      SELECT * FROM print_jobs
      WHERE status = 'printed'
      ORDER BY printed_at DESC
      LIMIT 1
    `
      )
      .get();
  }

  getJobStatus(id) {
    const result = this.db
      .prepare(
        `
      SELECT status FROM print_jobs WHERE id = ?
    `
      )
      .get(id);
    return result?.status || "not_found";
  }

  close() {
    this.db.close();
    console.log("Database connection closed");
  }
}