
import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import { ToDo, ToDoId, NewToDo } from '../domain/ToDo.entity.ts';
import { ToDoRepository, GetAllToDosParams } from '../port/ToDo.repository.ts';
import { Logger } from '../port/Logger.ts';
import { fileURLToPath } from 'url';
import * as path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.resolve(__dirname, '..', '..', 'data', 'todos.sqlite');

export class SQLiteToDoRepository implements ToDoRepository {
  private db: Database | null = null;
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async connect(): Promise<void> {
    const dir = path.dirname(DB_FILE);
    if (!require('fs').existsSync(dir)) {
      require('fs').mkdirSync(dir, { recursive: true });
    }

    this.db = await open({
      filename: DB_FILE,
      driver: sqlite3.Database,
    });

    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS todos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 50),
        completed INTEGER NOT NULL CHECK(completed IN (0, 1))
      )
    `);
    this.logger.info('✅ SQLiteToDoRepository connected');
  }

  async disconnect(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.logger.info('🔌 SQLiteToDoRepository disconnected');
    }
  }

  async getAll({ limit, offset }: GetAllToDosParams): Promise<ToDo[]> {
    if (!this.db) throw new Error('Database not connected');
    const stmt = await this.db.prepare(
      'SELECT id, title, completed FROM todos LIMIT ? OFFSET ?'
    );
    const rows = await stmt.all(limit, offset);
    await stmt.finalize();
    return rows.map(row => ({
      id: row.id,
      title: row.title,
      completed: Boolean(row.completed),
    }));
  }

  async getById(id: ToDoId): Promise<ToDo | null> {
    if (!this.db) throw new Error('Database not connected');
    const row = await this.db.get(
      'SELECT id, title, completed FROM todos WHERE id = ?',
      id
    );
    return row
      ? { id: row.id, title: row.title, completed: Boolean(row.completed) }
      : null;
  }

  async add(todo: NewToDo): Promise<ToDo> {
    if (!this.db) throw new Error('Database not connected');
    const result = await this.db.run(
      'INSERT INTO todos (title, completed) VALUES (?, ?)',
      todo.title,
      Number(todo.completed)
    );
    return {
      id: result.lastID || 0,
      ...todo,
    };
  }

  async update(todo: ToDo): Promise<ToDo | null> {
    if (!this.db) throw new Error('Database not connected');
    const result = await this.db.run(
      'UPDATE todos SET title = ?, completed = ? WHERE id = ?',
      todo.title,
      Number(todo.completed),
      todo.id
    );
    if (result.changes === 0) return null;
    return todo;
  }

  async delete(id: ToDoId): Promise<boolean> {
    if (!this.db) throw new Error('Database not connected');
    const result = await this.db.run('DELETE FROM todos WHERE id = ?', id);
    const changes = result?.changes ? result.changes > 0 : false;
    return changes;
  }
}