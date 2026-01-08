import { ToDo, ToDoId } from '../domain/ToDo.entity.ts';
import { GetAllToDosParams, ToDoRepository } from '../port/ToDo.repository.ts';
import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../port/Logger.ts';
import { IdGenerator } from '../util/IdGenerator.ts';
import { fileURLToPath } from 'url';


const __filename = fileURLToPath(import.meta.url);

const __dirname = path.dirname(__filename);


const DATA_FILE = path.resolve(__dirname, '..', '..', 'data', 'todos.json');
const SAVE_INTERVAL_MS = 5_000;

export class JSONToDoRepository implements ToDoRepository {
  private data: Map<ToDoId, ToDo> = new Map();
  private savePending = false;
  private loadPromise: Promise<void> | null = null;
  private logger: Logger;
  
  constructor(logger: Logger) {
    this.logger = logger;
    this.loadData();
    setInterval(() => this.flush(), SAVE_INTERVAL_MS);
  }

  async connect(): Promise<void> {
    await this.loadData();
    this.logger.info('JSONToDoRepository connected');
  }

  async disconnect(): Promise<void> {
    await this.flush();
    this.logger.info('JSONToDoRepository disconnected');
  }

  private async loadData(): Promise<void> {
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = (async () => {
      try {
        const dir = path.dirname(DATA_FILE);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        if (fs.existsSync(DATA_FILE)) {
          const rawData = await fs.promises.readFile(DATA_FILE, 'utf-8');
          const todos: ToDo[] = JSON.parse(rawData);
          this.data.clear();
          todos.forEach(todo => this.data.set(todo.id, todo));
        }
      } catch (error) {
        this.logger.error(`Failed to load JSON data: ${error}`);
        throw new Error('Data loading failed');
      }
    })();

    return this.loadPromise;
  }

  async getAll(params: GetAllToDosParams) {
    return Array.from(this.data.values())
      .slice(params.offset, params.offset + params.limit);
  }

  async getById(id: ToDoId)  {
    return this.data.get(id) || null;
  }

  async add(todo: ToDo) {
    const id = IdGenerator.generate();
    this.data.set(id, todo);
    this.scheduleSave();
    return todo;
  }

  async update(todo: ToDo) {
    if (!this.data.has(todo.id)) return null;
    this.data.set(todo.id, todo);
    this.scheduleSave();
    return todo;
  }

  async delete(id: ToDoId) {
    const deleted = this.data.delete(id);
    if (deleted) this.scheduleSave();
    return deleted;
  }

  private scheduleSave(): void {
    if (!this.savePending) {
      this.savePending = true;
      queueMicrotask(() => this.flush());
    }
  }

  private async flush(): Promise<void> {
    if (!this.savePending) return;

    try {
      const serialized = JSON.stringify(Array.from(this.data.values()), null, 2);
      await fs.promises.writeFile(DATA_FILE, serialized, 'utf-8');
      this.savePending = false;
    } catch (error) {
      this.logger.error(`Failed to save JSON data: ${error}`);
    }
  }
}