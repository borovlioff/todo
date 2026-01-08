import { IdGenerator } from '../util/IdGenerator.ts';
import { ToDo, ToDoId, NewToDo } from '../domain/ToDo.entity.ts';
import { GetAllToDosParams, ToDoRepository } from '../port/ToDo.repository.ts';
import { Logger } from '../port/Logger.ts';

export class InMemoryToDoRepository implements ToDoRepository {
  private storage: Map<ToDoId, ToDo> = new Map();
  private logger: Logger;
  constructor(logger: Logger) {
    this.logger = logger;
  }

  async connect(): Promise<void> {
    this.logger.info('InMemoryToDoRepository connected');
  }

  async disconnect(): Promise<void> {
    this.logger.info('InMemoryToDoRepository disconnected');
  }

  async getAll(params: GetAllToDosParams) {
    try {
      return Array.from(this.storage.values()).slice(params.offset, params.offset + params.limit);
    } catch (error) {
      this.logger.error(`InMemoryToDoRepository error in getAll: ${error}`);
      throw new Error('Failed to retrieve todos');
    }
  }

  async getById(id: ToDoId): Promise<ToDo | null> {
    try {
      const item = this.storage.get(id);
      return item || null;
    } catch (error) {
      this.logger.error(`InMemoryToDoRepository error in getById: ${error}`);
      throw new Error(`Failed to retrieve todo with id ${id}`);
    }
  }

  async add(todo: NewToDo): Promise<ToDo> {
    try {
      let id;
      do {
        id = IdGenerator.generate();
      } while (this.storage.has(id));

      const newItem = { id, ...todo };
      this.storage.set(id, newItem);
      return newItem;
    } catch (error) {
      this.logger.error(`InMemoryToDoRepository error in add: ${error}`);
      throw new Error('Failed to create todo');
    }
  }

  async update(todo: ToDo): Promise<ToDo | null> {
    try {
      if (!this.storage.has(todo.id)) return null;
      this.storage.set(todo.id, todo);
      return todo;
    } catch (error) {
      this.logger.error(`InMemoryToDoRepository error in update: ${error}`);
      throw new Error(`Failed to update todo with id ${todo.id}`);
    }
  }

  async delete(id: ToDoId): Promise<boolean> {
    try {
      return this.storage.delete(id);
    } catch (error) {
      this.logger.error(`InMemoryToDoRepository error in delete: ${error}`);
      throw new Error(`Failed to delete todo with id ${id}`);
    }
  }


}