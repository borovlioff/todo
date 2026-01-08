import { ToDoRepository } from '../port/ToDo.repository.ts';
import { ToDo, NewToDo, ToDoId } from './ToDo.entity.ts';
import { GetAllToDos, GetToDoById, AddToDo, UpdateToDo, DeleteToDo } from './ToDo.usecases.ts';
import { describe, it, expect, beforeEach } from '@jest/globals';

describe('ToDo Use Cases', () => {
  let repository: jest.Mocked<ToDoRepository>;
  let getAllUseCase: GetAllToDos;
  let getByIdUseCase: GetToDoById;
  let addUseCase: AddToDo;
  let updateUseCase: UpdateToDo;
  let deleteUseCase: DeleteToDo;

  const mockId: ToDoId = '123e4567-e89b-12d3-a456-426614174000' as ToDoId;
  const mockToDo: ToDo = {
    id: mockId,
    title: 'Test Todo',
    completed: false,
  };
  const mockNewToDo: NewToDo = {
    title: 'New Todo',
    completed: false,
  };

  beforeEach(() => {
    repository = {
      getAll: jest.fn(),
      getById: jest.fn(),
      add: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<ToDoRepository>;

    getAllUseCase = new GetAllToDos(repository);
    getByIdUseCase = new GetToDoById(repository);
    addUseCase = new AddToDo(repository);
    updateUseCase = new UpdateToDo(repository);
    deleteUseCase = new DeleteToDo(repository);
  });

  describe('GetAllToDos', () => {
    it('should return all todos', async () => {
      const todos = [mockToDo];
      repository.getAll.mockResolvedValue(todos);

      const result = await getAllUseCase.execute({ limit: 10, offset: 0 });

      expect(result).toEqual(todos);
      expect(repository.getAll).toHaveBeenCalledTimes(1);
    });
  });

  describe('GetToDoById', () => {
    it('should return todo by id', async () => {
      repository.getById.mockResolvedValue(mockToDo);

      const result = await getByIdUseCase.execute(mockId);

      expect(result).toEqual(mockToDo);
      expect(repository.getById).toHaveBeenCalledWith(mockId);
    });

    it('should return null if todo not found', async () => {
      repository.getById.mockResolvedValue(null);

      const result = await getByIdUseCase.execute(mockId);

      expect(result).toBeNull();
    });
  });

  describe('AddToDo', () => {
    it('should add a new todo', async () => {
      repository.add.mockResolvedValue(mockToDo);

      const result = await addUseCase.execute(mockNewToDo);

      expect(result).toEqual(mockToDo);
      expect(repository.add).toHaveBeenCalledWith(mockNewToDo);
    });
  });

  describe('UpdateToDo', () => {
    it('should update existing todo', async () => {
      repository.getById.mockResolvedValue(mockToDo);
      repository.update.mockResolvedValue(mockToDo);

      const result = await updateUseCase.execute(mockToDo);

      expect(result).toEqual(mockToDo);
      expect(repository.update).toHaveBeenCalledWith(mockToDo);
    });

    it('should return null if todo to update does not exist', async () => {
      repository.getById.mockResolvedValue(null);

      const result = await updateUseCase.execute(mockToDo);

      expect(result).toBeNull();
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('DeleteToDo', () => {
    it('should delete todo by id', async () => {
      repository.delete.mockResolvedValue(true);

      const result = await deleteUseCase.execute(mockId);

      expect(result).toBe(true);
      expect(repository.delete).toHaveBeenCalledWith(mockId);
    });
  });
});