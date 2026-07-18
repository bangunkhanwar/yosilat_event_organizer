const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./routes/auth.routes');
const eventsRoutes = require('./routes/events.routes');
const kontingenRoutes = require('./routes/kontingen.routes');
const atletRoutes = require('./routes/atlet.routes');
const officialRoutes = require('./routes/official.routes');
const pembayaranRoutes = require('./routes/pembayaran.routes');
const adminRoutes = require('./routes/admin.routes');
const errorHandler = require('./middleware/errorHandler');
const masterRoutes = require('./routes/master.routes');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/me', kontingenRoutes);
app.use('/api/me/event-kontingen/:ekId/atlet', atletRoutes);
app.use('/api/me/event-kontingen/:ekId/official', officialRoutes);
app.use('/api/me/event-kontingen/:ekId/pembayaran', pembayaranRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/master', masterRoutes);

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));
app.use(errorHandler);

module.exports = app;
