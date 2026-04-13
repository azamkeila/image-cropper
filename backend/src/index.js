require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { init } = require('./db');
const imageRoutes = require('./routes/image');
const configRoutes = require('./routes/config');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/image', imageRoutes);
app.use('/api/config', configRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

async function start() {
  await init();
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
}

start();
