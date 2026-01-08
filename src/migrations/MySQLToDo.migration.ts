
import mysql from 'mysql2/promise';
import { getDBPool } from '../config/MySQLToDo.config.ts';
import { exit } from 'process';

export async function createTodosTable(connection: mysql.Connection): Promise<void> {
  const query = `
    CREATE TABLE IF NOT EXISTS todos (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      completed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB CHARACTER SET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  await connection.execute(query);
  exit(0);
}

createTodosTable(getDBPool());