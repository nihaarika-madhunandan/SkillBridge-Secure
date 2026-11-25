import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    namedPlaceholders: true
});

pool.on('connection', (_connection) => {
    console.log('New MySQL connection established');
});

pool.on('error', (err) => {
    console.error('MySQL pool error:', err.message);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
        console.error('Database connection was closed. Attempting reconnect...');
    }
});

const testConnection = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('MySQL connected successfully');
        connection.release();
        return true;
    } catch (err) {
        console.error('MySQL connection failed:', err.message);
        return false;
    }
};

const query = async (sql, params = []) => {
    try {
        const [rows, fields] = await pool.query(sql, params);
        return [rows, fields];
    } catch (err) {
        console.error('Query error:', err.message);
        throw err;
    }
};

const getOne = async (sql, params = []) => {
    const [rows] = await query(sql, params);
    return rows[0] || null;
};

const withTransaction = async (callback) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const result = await callback(connection);
        await connection.commit();
        return result;
    } catch (err) {
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error('Transaction rollback failed:', rollbackError.message);
        }
        throw err;
    } finally {
        connection.release();
    }
};

export { pool, testConnection, query, getOne, withTransaction };
export default pool;
