const express = require('express');
const { MongoClient } = require('mongodb');
const os = require('os');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://user:txSJtofrTQaZlP6k@cluster0.7oef5zb.mongodb.net/';

if (!MONGODB_URI) {
  console.error('ERROR: La variable de entorno MONGODB_URI no esta definida.');
  process.exit(1);
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let coleccionProductos;

async function conectarDB() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  
  // Conexion exacta segun el enunciado: BD 'comercial_db' y coleccion 'productos'
  const db = client.db('comercial_db');
  coleccionProductos = db.collection('productos');
  
  console.log('Conectado exitosamente a MongoDB Atlas -> BD: comercial_db | Coleccion: productos');
}

// Endpoint de telemetria del contenedor
app.get('/api/estado', (req, res) => {
  res.json({
    estado: 'ACTIVO',
    contenedorId: os.hostname(),
    plataforma: process.platform,
    arquitectura: process.arch
  });
});

// GET: Obtener todos los productos (permite filtrar por ?categoria= o ?proveedor=)
app.get('/api/productos', async (req, res) => {
  try {
    const filtro = {};
    if (req.query.categoria) {
      filtro.categoria = req.query.categoria;
    }
    if (req.query.proveedor) {
      filtro.proveedor = req.query.proveedor;
    }

    const lista = await coleccionProductos
      .find(filtro)
      .sort({ _id: 1 })
      .toArray();

    res.status(200).json(lista);
  } catch (error) {
    res.status(500).json({ error: 'Error al consultar los productos en la base de datos.' });
  }
});

// GET: Obtener un producto especifico por su _id numerico
app.get('/api/productos/:id', async (req, res) => {
  try {
    const idNumerico = Number(req.params.id);
    if (Number.isNaN(idNumerico)) {
      return res.status(400).json({ error: 'El ID del producto debe ser numerico.' });
    }

    const producto = await coleccionProductos.findOne({ _id: idNumerico });
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    res.status(200).json(producto);
  } catch (error) {
    res.status(500).json({ error: 'Error al buscar el producto.' });
  }
});

conectarDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servicio Web escuchando en puerto ${PORT} | Contenedor: ${os.hostname()}`);
    });
  })
  .catch((err) => {
    console.error('Fallo critico de conexion a MongoDB Atlas:', err);
    process.exit(1);
  });
