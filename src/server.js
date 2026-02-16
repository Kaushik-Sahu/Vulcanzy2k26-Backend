require('dotenv').config();
const express = require('express');
const registeration_router = require("./routes/register.routes");
const authRoutes = require('./routes/authRoutes');
const s3 = require('./routes/s3.routes')
const { connectDB } = require("./config/db");
const cookieParser = require('cookie-parser');
const cors = require('cors');
const limiter = require('./middleware/rateLimiter');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:4000", // enter frontend here
  credentials: true
}));

app.use(cookieParser());
app.use(express.json());

app.use('/auth', authRoutes);
app.use("/register", registeration_router);
app.use('/s3', limiter, s3);

app.listen(PORT, () => {
  connectDB();
  console.log(`Server running on http://localhost:${PORT}`);
});