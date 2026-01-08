
import { ToDo } from "../domain/ToDo.entity.ts";

function isNullOrWhitespace(value: string): boolean {
    return value == null || value.trim().length === 0;
}


const Sheam = {
    title: {
        required: true,
        min: 3,
        max: 50
    },
    description: {
        required: false,
        min: 3,
        max: 500
    },
    completed: {
        default: false
    }
}

function SheamReader (todo:any){
    if (Sheam.title.required && isNullOrWhitespace(todo.title)) {
        return false;
    }
    if (Sheam.title.min && todo.title.length < Sheam.title.min) {
        return false;
    }
    if (Sheam.title.max && todo.title.length > Sheam.title.max) {
        return false;
    }
    if (!Sheam.description.required && isNullOrWhitespace(todo.description)) {
        return false;
    }
    if (todo.description.length < Sheam.description.min) {
        return false;
    }
    if (Sheam.description.max && todo.description.length > Sheam.description.max) {
        return false;
    }
    if (typeof Sheam.completed.default === 'boolean' && todo.completed === undefined) {
        todo.completed = Sheam.completed.default;
        return true;
    }

}

export function ToDoValidator(todo:ToDo): boolean {
    
    if(SheamReader(todo)){
        return false;
    }
    return true;
}