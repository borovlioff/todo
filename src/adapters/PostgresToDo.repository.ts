import { Pool, PoolConfig } from 'pg';
import { ToDo, ToDoId, NewToDo } from '../domain/ToDo.entity.ts';
import { ToDoRepository, GetAllToDosParams } from '../port/ToDo.repository.ts';
import { Logger } from '../port/Logger.ts';
import { Config } from '../port/Config.ts';

export class PostgresToDoRepository implements ToDoRepository {
  logger: Logger;
  private pool: Pool;
  private connected = false;

  constructor(config: Config, logger: Logger) {
    this.logger = logger;
    const dbConfig: PoolConfig = {
      host: config.DB_HOST,
      port: config.DB_PORT,
      user: config.DB_USER,
      password: config.DB_PASSWORD,
      database: config.DB_NAME,
    };
    this.pool = new Pool(dbConfig);
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    try {
      await this.pool.query('SELECT 1');
      this.connected = true;
      this.logger.info('✅Connect to PostgreSQL');
    } catch (error) {
      this.logger.error(`❌ Error connect to PostgreSQL: ${error}`);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.connected) return;
    await this.pool.end();
    this.connected = false;
    this.logger.info('🔌 Disconnect from PostgreSQL');
  }

  async getAll({ limit, offset }: GetAllToDosParams): Promise<ToDo[]> {
   try {
     const query = 'SELECT id, title, completed FROM todos ORDER BY id LIMIT $1 OFFSET $2';
    const { rows } = await this.pool.query(query, [limit, offset]);
    return rows.map(row => ({
      id: row.id,
      title: row.title,
      completed: row.completed,
    }));
   } catch (error) {
     this.logger.error(`❌ Error getAll from PostgreSQL: ${error}`);
     throw error;
   }
  }

  async getById(id: ToDoId): Promise<ToDo | null> {
   try {
     const query = 'SELECT id, title, completed FROM todos WHERE id = $1';
    const { rows } = await this.pool.query(query, [id]);
    if (rows.length === 0) return null;
    return rows[0];
   } catch (error) {
      this.logger.error(`❌ Error getById from PostgreSQL: ${error}`);
      throw error;
   }
  }

  async add({ title, completed }: NewToDo): Promise<ToDo> {
    try {
      const query = 'INSERT INTO todos (title, completed) VALUES ($1, $2) RETURNING id, title, completed';
    const { rows } = await this.pool.query(query, [title, completed]);
    return rows[0];
    } catch (error) {
      this.logger.error(`❌ Error add to PostgreSQL: ${error}`);
      throw error;
    }
  }

  async update(todo: ToDo): Promise<ToDo | null> {
    try {
      const query = 'UPDATE todos SET title = $1, completed = $2 WHERE id = $3 RETURNING id, title, completed';
    const { rows } = await this.pool.query(query, [todo.title, todo.completed, todo.id]);
    return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      this.logger.error(`❌ Error update to PostgreSQL: ${error}`);
      throw error;
    }
  }

  async delete(id: ToDoId): Promise<boolean> {
    try {
      const query = 'DELETE FROM todos WHERE id = $1';
    const result = await this.pool.query(query, [id]);
      return result?.rowCount !== 0;
    } catch (error) {
      this.logger.error(`❌ Error delete from PostgreSQL: ${error}`);
      throw error;
    }
  }
}