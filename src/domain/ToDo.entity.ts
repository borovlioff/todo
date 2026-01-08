
export type ToDoId = string | number;
export interface ToDo {
  id: ToDoId;
  title: string;
  completed: boolean;
}
export interface NewToDo {
  title: string;
  completed: boolean;
}