const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

// Servir el archivo HTML estático
app.use(express.static('.'));

// Conexión a la base de datos de Render
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Crear tabla de usuarios si no existe
const initDb = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id SERIAL PRIMARY KEY,
                nombre VARCHAR(100),
                email VARCHAR(100)
            );
        `);
        console.log("Tabla 'usuarios' lista.");
    } catch (err) {
        console.error("Error al crear tabla:", err);
    }
};
initDb();

// --- RUTAS DEL CRUD ---

// 1. Obtener todos los usuarios
app.get('/usuarios', async (req, res) => {
    const result = await pool.query('SELECT * FROM usuarios ORDER BY id ASC');
    res.json(result.rows);
});

// 2. Crear un usuario
app.post('/usuarios', async (req, res) => {
    const { nombre, email } = req.body;
    const result = await pool.query('INSERT INTO usuarios (nombre, email) VALUES ($1, $2) RETURNING *', [nombre, email]);
    res.json(result.rows[0]);
});

// 3. Eliminar un usuario
app.delete('/usuarios/:id', async (req, res) => {
    await pool.query('DELETE FROM usuarios WHERE id = $1', [req.params.id]);
    res.send("Usuario eliminado");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));

// 4. Actualizar un usuario (NUEVO)
app.put('/usuarios/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, email } = req.body;
    try {
        const result = await pool.query(
            'UPDATE usuarios SET nombre = $1, email = $2 WHERE id = $3 RETURNING *',
            [nombre, email, id]
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).send("Error al actualizar");
    }
});