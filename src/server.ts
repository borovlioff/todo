import { AdapterFactory } from './adapters/AdapterFactory.ts';

async function bootstrap() {
  try {
    const api = AdapterFactory.createApi();
    await api.start(3000);
  } catch (error) {
    console.error('🔥 Ошибка запуска сервера:', error);
    process.exit(1);
  }
}

bootstrap();