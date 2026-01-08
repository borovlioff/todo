export class IdGenerator {
  static generate(): string {
    return crypto.randomUUID?.() || require('crypto').randomUUID();
  }
}