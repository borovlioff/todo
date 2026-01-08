import 'dotenv/config';

const Config = {

    get PRODUCTION(): boolean {
        return process.env.PRODUCTION === 'true';
    },

    get DEFAULT_LIMIT(): number {
        const value = parseInt(process.env.DEFAULT_LIMIT || '');
        return isNaN(value) ? 10 : Math.max(1, Math.min(value, this.MAX_LIMIT));
    },

    get MAX_LIMIT(): number {
        const value = parseInt(process.env.MAX_LIMIT || '');
        return isNaN(value) ? 100 : Math.max(1, value);
    },

    get DEFAULT_OFFSET(): number {
        const value = parseInt(process.env.DEFAULT_OFFSET || '');
        return isNaN(value) ? 0 : Math.max(0, value);
    },

    get API_HOST(): string {
        return process.env.API_HOST || 'localhost';
    },

    get API_PORT(): number {
        const value = parseInt(process.env.API_PORT || '');
        return isNaN(value) ? 3000 : Math.max(1, value);
    },

    get CURRENT_API(): string {
        return process.env.CURRENT_API || 'native';
    },

    get CURRENT_LOGGER(): string {
        return process.env.CURRENT_LOGGER || 'console';
    },

    get CURRENT_BROKER(): string {
        return process.env.CURRENT_BROKER || 'RABBITMQ';
    },

    get CURRENT_DB(): string {
        return process.env.CURRENT_DB || 'redis';
    },

    get DB_HOST(): string {
        return process.env.DB_HOST || 'localhost';
    },

    get DB_PORT(): number {
        const value = parseInt(process.env.DB_PORT || '');
        return isNaN(value) ? 6379 : Math.max(1, value);
    },

    get DB_USER(): string {
        return process.env.DB_USER || 'root';
    },

    get DB_PASSWORD(): string {
        return process.env.DB_PASSWORD || 'root';
    },

    get DB_NAME(): string {
        return process.env.DB_NAME || 'todo_service';
    }
}

export default Config;