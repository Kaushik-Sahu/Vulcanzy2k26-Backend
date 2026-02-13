require('dotenv').config();
const express = require('express');
const registeration_router = require("./routes/register.routes");
const authRoutes = require('./routes/authRoutes');
const { connectDB } = require("./config/db");
const cookieParser = require('cookie-parser');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(cookieParser());
app.use(express.json());

app.use('/auth', authRoutes);
app.use("/register", registeration_router);

app.listen(PORT, () => {
  connectDB();
  console.log(`Server running on http://localhost:${PORT}`);
});