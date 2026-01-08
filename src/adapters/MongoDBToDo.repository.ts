// File: adapters/MongoDBToDoRepository.ts
import { Collection, MongoClient, OptionalId } from 'mongodb';
import { ToDo, ToDoId, NewToDo } from '../domain/ToDo.entity.ts';
import { GetAllToDosParams, ToDoRepository } from '../port/ToDo.repository.ts';
import { Logger } from '../port/Logger.ts';
import { Config } from '../port/Config.ts';


type MongoToDo = Omit<ToDo, 'id'> & { _id: string };

export class MongoDBToDoRepository implements ToDoRepository {
  private client: MongoClient | null = null;
  private _collection: Collection<MongoToDo> | null = null;
  private readonly dbName: string;
  private readonly collectionName = 'todos';

  constructor(private readonly config: Config, private readonly logger: Logger) {
    this.dbName = config.DB_NAME || 'todo_service';
  }

  private get collection(): Collection<MongoToDo> {
    if (!this._collection) {
      throw new Error('MongoDB collection not initialized. Call connect() first.');
    }
    return this._collection;
  }

  async connect(): Promise<void> {
    if (this.client) return;

    const uri = `mongodb://${this.config.DB_USER}:${this.config.DB_PASSWORD}@${this.config.DB_HOST}:${this.config.DB_PORT}/?authSource=admin`;
    this.client = new MongoClient(uri);

    try {
      await this.client.connect();
      const db = this.client.db(this.dbName);
      this._collection = db.collection<MongoToDo>(this.collectionName);
      this.logger.info('✅ Connected to MongoDB');
    } catch (error) {
      this.logger.error(`❌ Failed to connect to MongoDB: ${error}`);
      await this.disconnect();
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this._collection = null;
      this.logger.info('🔌 Disconnected from MongoDB');
    }
  }

  private toDomain(doc: MongoToDo): ToDo {
    return {
      id: doc._id,
      title: doc.title,
      completed: doc.completed,
    };
  }

  async getAll({ limit, offset }: GetAllToDosParams): Promise<ToDo[]> {
    const safeLimit = Math.max(0, limit);
    const safeOffset = Math.max(0, offset);
    const docs = await this.collection
      .find()
      .sort({ _id: 1 })
      .skip(safeOffset)
      .limit(safeLimit)
      .toArray();
    return docs.map(this.toDomain);
  }

  async getById(id: ToDoId): Promise<ToDo | null> {
    const doc = await this.collection.findOne({ _id: id as string });
    return doc ? this.toDomain(doc) : null;
  }

  async add(todo: NewToDo): Promise<ToDo> {
    const { title, completed } = todo;
    const mongoDoc = {
      title,
      completed
    };

    try {
      const result = await this.collection.insertOne(mongoDoc as MongoToDo);

      const generatedId = result.insertedId

      const fullTodo: ToDo = {
        id: generatedId,
        title:mongoDoc.title,
        completed:mongoDoc.completed,
      };

    

      return fullTodo;
    } catch (error) {
      this.logger.error(`Database error in add: ${error}`);
      throw new Error('Failed to create todo');
    }
  }

  async update(todo: ToDo): Promise<ToDo | null> {
    const { id, title, completed } = todo;
    const result = await this.collection.findOneAndUpdate(
      { _id: id as string },
      { $set: { title, completed } },
      { returnDocument: 'after' }
    );
    return result ? this.toDomain(result) : null;
  }

  async delete(id: ToDoId): Promise<boolean> {
    const result = await this.collection.deleteOne({ _id: id as string });
    return result.deletedCount > 0;
  }
}