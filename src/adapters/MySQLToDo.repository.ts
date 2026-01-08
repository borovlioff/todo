import mysql, { Pool, PoolOptions } from 'mysql2/promise';
import {
  ToDo,
  ToDoId,
  NewToDo,
} from '../domain/ToDo.entity.ts';
import { ToDoRepository, GetAllToDosParams } from '../port/ToDo.repository.ts';
import { Config } from '../port/Config.ts';
import { Logger } from '../port/Logger.ts';



export class MySqlToDoRepository implements ToDoRepository {
  private pool: Pool;
  private logger: Logger;

  constructor(config: Config, logger: Logger) {
    this.logger = logger;
    const dbConfig: PoolOptions = {
      host: config.DB_HOST,
      port: config.DB_PORT,
      user: config.DB_USER,
      password: config.DB_PASSWORD,
      database: config.DB_NAME,
      connectionLimit: 10,
      timezone: 'Z',
    };
    this.pool = mysql.createPool(dbConfig);
  }

  async connect(): Promise<void> {
    try {
      const conn = await this.pool.getConnection();
      await conn.ping();
      conn.release();
      this.logger.info('MySQLToDoRepository connected');
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in connect: ${error}`);
    }

  }

  async disconnect(): Promise<void> {
    try {
      await this.pool.end();
      this.logger.info('MySQLToDoRepository disconnected');
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in disconnect: ${error}`);
    }
  }

  async getAll({ limit, offset }: GetAllToDosParams) {
    try {
      const [rows] = await this.pool.execute(
        'SELECT id, title, completed FROM todos LIMIT ? OFFSET ?',
        [limit, offset]
      );
      return rows as ToDo[];
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in getAll: ${error}`);
      throw new Error('Failed to retrieve todos');
    }
  }

  async getById(id: ToDoId): Promise<ToDo | null> {
    try {
      const [rows] = await this.pool.execute(
        'SELECT id, title, completed FROM todos WHERE id = ?',
        [id]
      );
      const row = (rows as ToDo[])[0];
      return row
        ? {
          id: row.id,
          title: row.title,
          completed: Boolean(row.completed),
        }
        : null;
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in getById: ${error}`);
      throw new Error(`Failed to retrieve todo with id ${id}`);
    }
  }

  async add(todo: NewToDo): Promise<ToDo> {
    try {
      const { title, completed } = todo;
      const [result] = await this.pool.execute<any>(
        'INSERT INTO todos (title, completed) VALUES (?, ?)',
        [title, completed]
      );
      return { id: result.insertId, ...todo };
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in add: ${error}`);
      throw new Error('Failed to create todo');
    }
  }

  async update(todo: ToDo): Promise<ToDo | null> {
    const { id, title, completed } = todo;
    try {
      const [result] = await this.pool.execute<any>(
        'UPDATE todos SET title = ?, completed = ? WHERE id = ?',
        [title, completed, id]
      );
      if (result.affectedRows === 0) return null;
      return todo;
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in update: ${error}`);
      throw new Error(`Failed to update todo with id ${id}`);
    }
  }

  async delete(id: ToDoId): Promise<boolean> {
    try {
      const [result] = await this.pool.execute<any>(
        'DELETE FROM todos WHERE id = ?',
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      this.logger.error(`MySQLToDoRepository error in delete: ${error}`);
      throw new Error(`Failed to delete todo with id ${id}`);
    }
  }
}