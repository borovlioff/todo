import { createServer, Server as HttpServer } from 'http';
import { parse } from 'url';
import { Readable } from 'stream';
import { AddToDo, DeleteToDo, GetAllToDos, GetToDoById, UpdateToDo } from '../domain/ToDo.usecases.ts';
import { Logger } from '../port/Logger.ts';
import { Config } from '../config/Config.ts';

const { DEFAULT_LIMIT, MAX_LIMIT, DEFAULT_OFFSET } = Config;

type JsonBody = { title?: string; completed?: boolean };

function readBody(stream: Readable): Promise<JsonBody> {
  return new Promise((resolve, reject) => {
    let data = '';
    stream.on('data', (chunk) => (data += chunk));
    stream.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    stream.on('error', reject);
  });
}

function sendResponse(
  res: any,
  statusCode: number,
  body: Record<string, any> | null = null
) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  if (body !== null) {
    res.end(JSON.stringify(body));
  } else {
    res.end();
  }
}

export class NativeHttpApi {
  private server: HttpServer;
  private readonly port: number;

  constructor(
    private readonly getAllUseCase: GetAllToDos,
    private readonly getByIdUseCase: GetToDoById,
    private readonly addUseCase: AddToDo,
    private readonly updateUseCase: UpdateToDo,
    private readonly deleteUseCase: DeleteToDo,
    private readonly logger: Logger,
    port: number = 3000
  ) {
    this.port = port;
    this.server = createServer(async (req, res) => {
      const url = parse(req.url!, true);
      const path = url.pathname;
      const method = req.method;

      // Корневой маршрут
      if (path === '/api' && method === 'GET') {
        sendResponse(res, 200, {
          message: 'ToDo API',
          versions: ['v1'],
          docs: '/api/v1/docs',
        });
        return;
      }

      // Префикс API
      if (!path?.startsWith('/api/v1')) {
        res.statusCode = 404;
        res.end();
        return;
      }

      try {
        if (path === '/api/v1/todos') {
          if (method === 'GET') {
            const limit = Math.min(
              parseInt(url.query.limit as string) || DEFAULT_LIMIT,
              MAX_LIMIT
            );
            const offset = Math.max(
              parseInt(url.query.offset as string) || DEFAULT_OFFSET,
              0
            );
            const todos = await this.getAllUseCase.execute({ limit, offset });
            sendResponse(res, 200, todos);

          } else if (method === 'POST') {
            const body = await readBody(req);
            if (!body.title || typeof body.completed !== 'boolean') {
              sendResponse(res, 400, {
                error: 'Invalid input',
                required: { title: 'string', completed: 'boolean' },
              });
              return;
            }
            const newTodo = await this.addUseCase.execute({
              title: body.title,
              completed: body.completed,
            });
            sendResponse(res, 201, newTodo);

          } else {
            res.statusCode = 405;
            res.end();
          }
        } else if (path.match(/^\/api\/v1\/todos\/[^/]+$/)) {
          const id = path.split('/')[4];
          if (method === 'GET') {
            const todo = await this.getByIdUseCase.execute(id);
            if (!todo) {
              sendResponse(res, 404, { error: 'Todo not found' });
            } else {
              sendResponse(res, 200, todo);
            }
          } else if (method === 'PUT') {
            const body = await readBody(req);
            if (!body.title || typeof body.completed !== 'boolean') {
              sendResponse(res, 400, {
                error: 'Invalid input',
                required: { title: 'string', completed: 'boolean' },
              });
              return;
            }
            const existing = await this.getByIdUseCase.execute(id);
            if (!existing) {
              sendResponse(res, 404, { error: 'Todo not found' });
              return;
            }
            const updated = await this.updateUseCase.execute({
              id,
              title: body.title,
              completed: body.completed,
            });
            sendResponse(res, 200, updated);

          } else if (method === 'DELETE') {
            const deleted = await this.deleteUseCase.execute(id);
            res.statusCode = deleted ? 204 : 404;
            res.end();

          } else {
            res.statusCode = 405;
            res.end();
          }
        } else {
          res.statusCode = 404;
          res.end();
        }
      } catch (error: any) {
        this.logger.error(`HTTP handler failed: ${error.message}`);
        sendResponse(res, 500, { error: 'Internal server error' });
      }
    });
  }

  async start(port: number = this.port): Promise<void> {
    this.server.listen(port, () => {
      this.logger.info(`✅ Native HTTP API запущен на порту ${port}`);
      this.logger.info(`📘 Доступные маршруты: /api/v1/todos`);
    });
  }
}