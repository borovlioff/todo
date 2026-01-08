import { ToDo, ToDoId, NewToDo } from "../domain/ToDo.entity.ts";

export interface GetAllToDosParams {
  limit: number;
  offset: number;
}


export interface ToDoRepository {
  getAll({ limit, offset }: GetAllToDosParams): Promise<ToDo[]>;
  getById(id: ToDoId): Promise<ToDo | null>;
  add(todo: NewToDo): Promise<ToDo>;
  update(todo: ToDo): Promise<ToDo | null>;
  delete(id: ToDoId): Promise<boolean>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
}