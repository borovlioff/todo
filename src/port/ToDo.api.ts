export interface ToDoApi {
    start(port: number): Promise<void>;
    stop(): Promise<void>;
}