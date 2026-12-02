import { createConnection } from 'mysql2/promise';

export async function crearBaseSiNoExiste(): Promise<void> {
  const nombre = process.env.DB_NAME;
  if (!nombre || !/^[A-Za-z0-9_]+$/.test(nombre)) {
    throw new Error('DB_NAME falta en el .env o tiene caracteres no válidos');
  }

  const conexion = await createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? '',
  });
  try {
    await conexion.query(`CREATE DATABASE IF NOT EXISTS \`${nombre}\``);
  } finally {
    await conexion.end();
  }
}
