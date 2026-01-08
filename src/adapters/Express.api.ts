import express, { Application, Request, Response } from 'express';
import { AddToDo, DeleteToDo, GetAllToDos, GetToDoById, UpdateToDo } from '../domain/ToDo.usecases.js';
import { Logger } from '../port/Logger.ts';
import { Config } from '../config/Config.ts';
import { Server } from 'http';


const {DEFAULT_LIMIT, MAX_LIMIT, DEFAULT_OFFSET} = Config;


export class ExpressApi {
  private server: Server|null = null;
  private app: Application;

  constructor(
    private readonly getAllUseCase: GetAllToDos,
    private readonly getByIdUseCase: GetToDoById,
    private readonly addUseCase: AddToDo,
    private readonly updateUseCase: UpdateToDo,
    private readonly deleteUseCase: DeleteToDo,
    private readonly logger: Logger
  ) {
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
  }

  private setupRoutes(): void {
    const router = express.Router();

    
    router.get('/todos', async (req: Request, res: Response) => {
      try {
        const limit = Math.min(
          parseInt(req.query.limit as string) || DEFAULT_LIMIT,
          MAX_LIMIT
        );
        const offset = Math.max(
          parseInt(req.query.offset as string) || DEFAULT_OFFSET,
          0
        );

        const todos = await this.getAllUseCase.execute({ limit, offset });
        res.json(todos);
      } catch (error) {
        this.logger.error(`GET /todos failed: ${error instanceof Error ? error.message : String(error)}`);
        res.status(500).json({ error: 'Failed to fetch todos' });
      }
    });

    
    router.get('/todos/:id', async (req: Request, res: Response) => {
      try {
        const id = req.params.id;
        const todo = await this.getByIdUseCase.execute(id);
        if (!todo) return res.status(404).json({ error: 'Todo not found' });
        res.json(todo);
      } catch (error) {
        this.logger.error(`GET /todos/${req.params.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        res.status(500).json({ error: 'Failed to fetch todo' });
      }
    });

    
    router.post('/todos', async (req: Request, res: Response) => {
      try {
        const { title, completed } = req.body;
        if (!title || typeof completed !== 'boolean') {
          return res.status(400).json({
            error: 'Invalid input',
            required: { title: 'string', completed: 'boolean' },
          });
        }

        const newTodo = await this.addUseCase.execute({ title, completed });
        res.status(201).json(newTodo);
      } catch (error) {
        this.logger.error(`POST /todos failed: ${error instanceof Error ? error.message : String(error)}`);
        res.status(500).json({ error: 'Failed to create todo' });
      }
    });

    
    router.put('/todos/:id', async (req: Request, res: Response) => {
      try {
        const id = req.params.id;
        const { title, completed } = req.body;
        if (!title || typeof completed !== 'boolean') {
          return res.status(400).json({
            error: 'Invalid input',
            required: { title: 'string', completed: 'boolean' },
          });
        }

        const existing = await this.getByIdUseCase.execute(id);
        if (!existing) return res.status(404).json({ error: 'Todo not found' });

        const updated = await this.updateUseCase.execute({ id, title, completed });
        res.json(updated);
      } catch (error) {
        this.logger.error(`PUT /todos/${req.params.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        res.status(500).json({ error: 'Failed to update todo' });
      }
    });

    
    router.delete('/todos/:id', async (req: Request, res: Response) => {
      try {
        const id = req.params.id;
        const deleted = await this.deleteUseCase.execute(id);
        res.status(deleted ? 204 : 404).end();
      } catch (error) {
        this.logger.error(`DELETE /todos/${req.params.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        res.status(500).json({ error: 'Failed to delete todo' });
      }
    });

    this.app.use('/api/v1', router);

    
    this.app.get('/api', (req, res) => {
      res.json({
        message: 'ToDo API',
        versions: ['v1'],
        docs: '/api/v1/docs',
      });
    });
  }

  async start(port: number): Promise<void> {
   this.server = this.app.listen(port, () => {
      this.logger.info(`✅ Express API запущен на порту ${port}`);
      this.logger.info(`📘 Доступные маршруты: /api/v1/todos`);
    });
  }

  async stop(): Promise<void> {
    if (this.server) {
      this.server.close();
    }
  }
}