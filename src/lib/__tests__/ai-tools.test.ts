import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { db } from "../db.ts";
import { executeAiTool } from "../ai-tools.ts";

/**
 * AI 工具写路径回归：工具调用必须复用领域写入口，而不是另一套裸 SQL。
 * 重点固定事务副作用（项目时间戳、字段归一化）与用户归属。
 */

let seq = 0;
const users: string[] = [];
function user(): string {
  const uid = `ai-tool-test-${Date.now()}-${seq++}`;
  db.prepare(
    "INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, 'hash', ?)",
  ).run(uid, uid, Date.now());
  users.push(uid);
  return uid;
}

function projectUpdatedAt(id: string): number {
  return (db.prepare("SELECT updated_at FROM projects WHERE id = ?").get(id) as { updated_at: number }).updated_at;
}

after(() => {
  for (const uid of users) {
    db.prepare("DELETE FROM user_todos WHERE user_id = ?").run(uid);
    db.prepare("DELETE FROM projects WHERE user_id = ?").run(uid);
    db.prepare("DELETE FROM users WHERE id = ?").run(uid);
  }
});

describe("AI tool write paths", () => {
  it("creates a todo through the domain entry and refreshes its project", () => {
    const uid = user();
    const project = executeAiTool(uid, { tool: "create_project", args: { name: "P" } });
    assert.equal(project.ok, true);
    const projectId = (db.prepare("SELECT id FROM projects WHERE user_id = ?").get(uid) as { id: string }).id;
    const before = projectUpdatedAt(projectId);

    const result = executeAiTool(uid, {
      tool: "create_todo",
      args: { title: "AI 任务", priority: "high", dueDate: "2026-12-01", projectId },
    });
    assert.equal(result.ok, true);
    const row = db.prepare("SELECT title, priority, due_date, project_id FROM user_todos WHERE user_id = ?").get(uid) as {
      title: string; priority: string; due_date: string; project_id: string;
    };
    assert.deepEqual({ ...row }, { title: "AI 任务", priority: "high", due_date: "2026-12-01", project_id: projectId });
    assert.ok(projectUpdatedAt(projectId) >= before);
  });

  it("updates todos and projects through the same validation as the API", () => {
    const uid = user();
    executeAiTool(uid, { tool: "create_project", args: { name: "P" } });
    const projectId = (db.prepare("SELECT id FROM projects WHERE user_id = ?").get(uid) as { id: string }).id;
    executeAiTool(uid, { tool: "create_todo", args: { title: "T" } });
    const todoId = (db.prepare("SELECT id FROM user_todos WHERE user_id = ?").get(uid) as { id: string }).id;

    assert.equal(executeAiTool(uid, { tool: "update_todo", args: { id: todoId, done: true, title: "T2", priority: "urgent" } }).ok, true);
    assert.equal(executeAiTool(uid, { tool: "update_project", args: { id: projectId, name: "P2", color: "" } }).ok, true);

    const todo = db.prepare("SELECT title, done, priority FROM user_todos WHERE id = ?").get(todoId) as { title: string; done: number; priority: string };
    assert.deepEqual({ ...todo }, { title: "T2", done: 1, priority: "medium" });
    const project = db.prepare("SELECT name, status_color FROM projects WHERE id = ?").get(projectId) as { name: string; status_color: string };
    assert.equal(project.name, "P2");
    assert.equal(project.status_color, "");
  });

  it("does not modify another user's entities", () => {
    const owner = user();
    const intruder = user();
    executeAiTool(owner, { tool: "create_todo", args: { title: "T" } });
    const todoId = (db.prepare("SELECT id FROM user_todos WHERE user_id = ?").get(owner) as { id: string }).id;

    assert.equal(executeAiTool(intruder, { tool: "update_todo", args: { id: todoId, title: "hijack" } }).ok, false);
    const todo = db.prepare("SELECT title FROM user_todos WHERE id = ?").get(todoId) as { title: string };
    assert.equal(todo.title, "T");
  });
});
