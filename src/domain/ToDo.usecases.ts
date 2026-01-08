import { GetAllToDosParams, ToDoRepository } from "../port/ToDo.repository.ts";
import { ToDo, NewToDo, ToDoId } from "./ToDo.entity.ts";


export class GetAllToDos {
  constructor(private readonly repository: ToDoRepository) {}
  async execute(params: GetAllToDosParams): Promise<ToDo[]> {
    return this.repository.getAll(params);
  }
}

export class GetToDoById {
  constructor(private readonly repository: ToDoRepository) {}
  async execute(id: ToDoId): Promise<ToDo | null> {
    const todo = await this.repository.getById(id);
    return todo;
  }
}

export class AddToDo {
  constructor(private readonly repository: ToDoRepository) {}
  async execute(newTodo: NewToDo): Promise<ToDo> {
    return this.repository.add(newTodo);
  }
}

export class UpdateToDo {
  constructor(private readonly repository: ToDoRepository) {}
  async execute(todo: ToDo): Promise<ToDo | null> {
    const existing = await this.repository.getById(todo.id);
    if (!existing) return null;
    return this.repository.update(todo);
  }
}

export class DeleteToDo {
  constructor(private readonly repository: ToDoRepository) {}
  async execute(id: ToDoId): Promise<boolean> {
    return this.repository.delete(id);
  }
}