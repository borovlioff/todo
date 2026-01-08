// File: adapters/RedisToDoRepository.ts
import { createClient, RedisClientType } from 'redis';
import { ToDo, ToDoId, NewToDo } from '../domain/ToDo.entity.ts';
import { GetAllToDosParams, ToDoRepository } from '../port/ToDo.repository.ts';
import { Logger } from '../port/Logger.ts';
import { IdGenerator } from '../util/IdGenerator.ts';
import { Config } from '../port/Config.ts';

export class RedisToDoRepository implements ToDoRepository {
  private readonly keyPrefix = 'todo:';
  private readonly listKey = 'todos:all';
  private client: RedisClientType;
  private connected = false;

  constructor(private readonly config: Config, private readonly logger: Logger) {
    this.client = createClient({
      url: `redis://${this.config.DB_HOST}:${this.config.DB_PORT}`,
      username: this.config.DB_USER !== 'root' ? this.config.DB_USER : undefined,
      password: this.config.DB_PASSWORD !== 'root' ? this.config.DB_PASSWORD : undefined,
    });

    this.client.on('error', (err) => {
      this.logger.error(`Redis client error: ${err}`);
    });
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    await this.client.connect();
    this.connected = true;
    this.logger.info('✅ Connected to Redis');
  }

  async disconnect(): Promise<void> {
    if (!this.connected) return;
    await this.client.disconnect();
    this.connected = false;
    this.logger.info('🔌 Disconnected from Redis');
  }

  async getAll({ limit, offset }: GetAllToDosParams): Promise<ToDo[]> {
    const end = offset + limit - 1;
    const ids = await this.client.LRANGE(this.listKey, offset, end);
    const todos: ToDo[] = [];

    if (ids.length === 0) return todos;

    const promises = ids.map(id => this.client.get(`${this.keyPrefix}${id}`));
    const rawValues = await Promise.all(promises);

    for (const raw of rawValues) {
      if (raw) {
        try {
          todos.push(JSON.parse(raw));
        } catch (e) {
          this.logger.warn(`Malformed data in Redis: ${raw}`);
        }
      }
    }

    return todos;
  }

  async getById(id: ToDoId): Promise<ToDo | null> {
    const raw = await this.client.get(`${this.keyPrefix}${id}`);
    return raw ? JSON.parse(raw) : null;
  }

  async add(todo: NewToDo): Promise<ToDo> {
    const id = IdGenerator.generate();
    const fullTodo: ToDo = { id, ...todo };

    const serialized = JSON.stringify(fullTodo);
    await this.client
      .multi()
      .set(`${this.keyPrefix}${id}`, serialized)
      .LPUSH(this.listKey, id)
      .exec();

    return fullTodo;
  }

  async update(todo: ToDo): Promise<ToDo | null> {
    const exists = await this.client.exists(`${this.keyPrefix}${todo.id}`);
    if (!exists) return null;

    await this.client.set(`${this.keyPrefix}${todo.id}`, JSON.stringify(todo));
    return todo;
  }

  async delete(id: ToDoId): Promise<boolean> {
    const exists = await this.client.exists(`${this.keyPrefix}${id}`);
    if (!exists) return false;

    await this.client
      .multi()
      .del(`${this.keyPrefix}${id}`)
      .LREM(this.listKey, 0, `${id}`)
      .exec();

    return true;
  }
}