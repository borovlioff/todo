export interface MessageBroker {
  start(): Promise<void>;
  stop(): Promise<void>;
}