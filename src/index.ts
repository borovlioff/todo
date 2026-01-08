import { AdapterFactory } from "./adapters/AdapterFactory.ts";
import { AddToDo, DeleteToDo, GetAllToDos, GetToDoById, UpdateToDo } from "./domain/ToDo.usecases.ts";

export default function ToDo(){
    const repo = AdapterFactory.createRepository();
       const deps = {
          getAll: new GetAllToDos(repo),
          getById: new GetToDoById(repo),
          add: new AddToDo(repo),
          update: new UpdateToDo(repo),
          delete: new DeleteToDo(repo),
        };
    return deps;
}