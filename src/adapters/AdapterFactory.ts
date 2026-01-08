import { ToDoRepository } from '../port/ToDo.repository.ts';
import { Logger } from '../port/Logger.ts';
import { MySqlToDoRepository } from '../adapters/MySQLToDo.repository.ts';
import { InMemoryToDoRepository } from '../adapters/InMemoryToDo.repository.ts';
import { JSONToDoRepository } from '../adapters/JsonToDo.repository.ts';
import { ConsoleLogger } from '../adapters/ConsoleLogger.logger.ts';
import { ExpressApi } from '../adapters/Express.api.ts';

import { GetAllToDos, GetToDoById, AddToDo, UpdateToDo, DeleteToDo } from '../domain/ToDo.usecases.ts';
import 'dotenv/config';
import { KoaApi } from './Koa.api.ts';
import { NativeHttpApi } from './NativeHttp.api.ts';
import { PostgresToDoRepository } from './PostgresToDo.repository.ts';
import { MongoDBToDoRepository } from './MongoDBToDo.repository.ts';
import { FileLogger } from './FileLogger.logger.ts';
import { RedisToDoRepository } from './RedisToDo.repository.ts';
import Config from '../config/Config.ts';
import { SQLiteToDoRepository } from './SQLiteToDo.repository.ts';
import { ToDoApi } from '../port/ToDo.api.ts';



export class AdapterFactory {
  private static logger: Logger | null = null;
  private static repository: ToDoRepository | null = null;
  private static api: ToDoApi | null = null;

  // static createMessageBroker(
  //   useCases: {
  //     getAll: GetAllToDos;
  //     getById: GetToDoById;
  //     add: AddToDo;
  //     update: UpdateToDo;
  //     delete: DeleteToDo;
  //   },
  //   logger: Logger
  // ): MessageBrokerPort {
  //   const brokerType = process.env.CURRENT_BROKER || 'RABBITMQ';
  //   switch (brokerType) {
  //     case 'RABBITMQ':
  //       return new RabbitMQAdapter(
  //         useCases.getAll,
  //         useCases.getById,
  //         useCases.add,
  //         useCases.update,
  //         useCases.delete,
  //         logger
  //       );
  //     default:
  //       throw new Error(`Брокер не поддерживается: ${brokerType}`);
  //   }
  // }

  // --- Logger ---
  static createLogger(): Logger {
    if (this.logger) return this.logger;

    const type = Config.CURRENT_LOGGER?.trim().toLowerCase() || 'console';

    switch (type) {
      case 'console':
        this.logger = new ConsoleLogger();
        break;
      case 'file':
        this.logger = new FileLogger();
        break;
      default:
        console.warn(`⚠️ Logger "${type}" not found. Using ConsoleLogger.`);
        this.logger = new ConsoleLogger();
    }

    return this.logger;
  }

  // --- Repository ---
  static createRepository(): ToDoRepository {
    if (this.repository) return this.repository;
 
    const dbType = Config.CURRENT_DB;
    const logger = this.createLogger();

    switch (dbType) {
      case 'sqlite':
        this.repository = new SQLiteToDoRepository(logger);
        break;
      case 'mysql':
        this.repository = new MySqlToDoRepository(Config, logger);
        break;
      case 'json':
        this.repository = new JSONToDoRepository(logger);
        break;
      case 'inmemory':
        this.repository = new InMemoryToDoRepository(logger);
        break;
      case 'redis':
        this.repository = new RedisToDoRepository(Config, logger);
        break;
      case 'postgres':
        this.repository = new PostgresToDoRepository(Config, logger);
        break;
      case 'mongo':
        this.repository = new MongoDBToDoRepository(Config, logger);
        break;
      default:
        throw new Error(
          `❌ Неподдерживаемый CURRENT_DB: "${dbType}". Допустимые: mysql, json, inmemory`
        );
    }

    return this.repository;
  }

  // --- API Adapters ---
  static createApi(): { start(port: number): Promise<void> } {
    const apiType = process.env.CURRENT_API?.trim().toLowerCase();
    const logger = this.createLogger();
    const repo = this.createRepository();


    const deps = {
      getAll: new GetAllToDos(repo),
      getById: new GetToDoById(repo),
      add: new AddToDo(repo),
      update: new UpdateToDo(repo),
      delete: new DeleteToDo(repo),
    };

    switch (apiType) {
      case 'express':
        return new ExpressApi(
          deps.getAll,
          deps.getById,
          deps.add,
          deps.update,
          deps.delete,
          logger
        );

      case 'koa':
        return new KoaApi(
          deps.getAll,
          deps.getById,
          deps.add,
          deps.update,
          deps.delete,
          logger
        );

      case 'native':
      case 'http':
        return new NativeHttpApi(
          deps.getAll,
          deps.getById,
          deps.add,
          deps.update,
          deps.delete,
          logger
        );

      default:
        throw new Error(
          `❌ Неподдерживаемый CURRENT_API: "${apiType}". Допустимые: express, koa, native`
        );
    }
  }


  static async shutdown(): Promise<void> {
   
  }
}