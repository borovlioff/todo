import Koa from 'koa';
import Router from '@koa/router';
import bodyParser from 'koa-bodyparser';
import { AddToDo, DeleteToDo, GetAllToDos, GetToDoById, UpdateToDo } from '../domain/ToDo.usecases.ts';
import { Logger } from '../port/Logger.ts';
import { Config } from '../config/Config.ts';
import { Server } from 'http';

const { DEFAULT_LIMIT, MAX_LIMIT, DEFAULT_OFFSET } = Config;

export class KoaApi {
  private server: Server|null = null;
  private app: Koa;
  private router: Router;

  constructor(
    private readonly getAllUseCase: GetAllToDos,
    private readonly getByIdUseCase: GetToDoById,
    private readonly addUseCase: AddToDo,
    private readonly updateUseCase: UpdateToDo,
    private readonly deleteUseCase: DeleteToDo,
    private readonly logger: Logger
  ) {
    this.app = new Koa();
    this.router = new Router({ prefix: '/api/v1' });
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(bodyParser());
  }

  private setupRoutes(): void {
    const { router } = this;

    
    this.app.use(async (ctx, next) => {
      if (ctx.path === '/api' && ctx.method === 'GET') {
        ctx.body = {
          message: 'ToDo API',
          versions: ['v1'],
          docs: '/api/v1/docs',
        };
        return;
      }
      await next();
    });

    
    router.get('/todos', async (ctx) => {
      try {
        const limit = Math.min(
          parseInt(ctx.query.limit as string) || DEFAULT_LIMIT,
          MAX_LIMIT
        );
        const offset = Math.max(
          parseInt(ctx.query.offset as string) || DEFAULT_OFFSET,
          0
        );

        const todos = await this.getAllUseCase.execute({ limit, offset });
        ctx.body = todos;
      } catch (error) {
        this.logger.error(`GET /todos failed: ${error instanceof Error ? error.message : String(error)}`);
        ctx.status = 500;
        ctx.body = { error: 'Failed to fetch todos' };
      }
    });

    
    router.get('/todos/:id', async (ctx) => {
      try {
        const id = ctx.params.id;
        const todo = await this.getByIdUseCase.execute(id);

        if (!todo) {
          ctx.status = 404;
          ctx.body = { error: 'Todo not found' };
          return;
        }

        ctx.body = todo;
      } catch (error) {
        this.logger.error(`GET /todos/${ctx.params.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        ctx.status = 500;
        ctx.body = { error: 'Failed to fetch todo' };
      }
    });

    
    router.post('/todos', async (ctx) => {
      try {
        const { title, completed } = ctx.request.body as { title?: string; completed?: boolean };

        if (!title || typeof completed !== 'boolean') {
          ctx.status = 400;
          ctx.body = {
            error: 'Invalid input',
            required: { title: 'string', completed: 'boolean' },
          };
          return;
        }

        const newTodo = await this.addUseCase.execute({ title, completed });
        ctx.status = 201;
        ctx.body = newTodo;
      } catch (error) {
        this.logger.error(`POST /todos failed: ${error instanceof Error ? error.message : String(error)}`);
        ctx.status = 500;
        ctx.body = { error: 'Failed to create todo' };
      }
    });

    
    router.put('/todos/:id', async (ctx) => {
      try {
        const id = ctx.params.id;
        const { title, completed } = ctx.request.body as { title?: string; completed?: boolean };

        if (!title || typeof completed !== 'boolean') {
          ctx.status = 400;
          ctx.body = {
            error: 'Invalid input',
            required: { title: 'string', completed: 'boolean' },
          };
          return;
        }

        const existing = await this.getByIdUseCase.execute(id);
        if (!existing) {
          ctx.status = 404;
          ctx.body = { error: 'Todo not found' };
          return;
        }

        const updated = await this.updateUseCase.execute({ id, title, completed });
        ctx.body = updated;
      } catch (error) {
        this.logger.error(`PUT /todos/${ctx.params.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        ctx.status = 500;
        ctx.body = { error: 'Failed to update todo' };
      }
    });

    
    router.delete('/todos/:id', async (ctx) => {
      try {
        const id = ctx.params.id;
        const deleted = await this.deleteUseCase.execute(id);

        ctx.status = deleted ? 204 : 404;
        if (!deleted) ctx.body = { error: 'Todo not found' };
      } catch (error) {
        this.logger.error(`DELETE /todos/${ctx.params.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        ctx.status = 500;
        ctx.body = { error: 'Failed to delete todo' };
      }
    });

    this.app.use(this.router.routes()).use(this.router.allowedMethods());
  }

  async start(port: number): Promise<void> {
   this.server = this.app.listen(port, () => {
      this.logger.info(`✅ Koa API запущен на порту ${port}`);
      this.logger.info(`📘 Доступные маршруты: /api/v1/todos`);
    });
  }

  async stop(): Promise<void> {
    this.server?.close();
  }
}