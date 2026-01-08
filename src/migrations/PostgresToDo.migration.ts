import { getPostgresPool } from '../config/PostgresToDo.config.ts';
import { exit } from 'process';

async function createTodosTable() {
  const client = await getPostgresPool().connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id BIGSERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        completed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query('COMMIT');
    console.log('✅ Таблица "todos" успешно создана в PostgreSQL');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Ошибка при создании таблицы:', error);
  } finally {
    client.release();
    exit(0);
  }
}

createTodosTable();