const express = require('express');
const register_info = require("./routes/register.routes");
const { connectDB } = require("./config/db");
const authRoutes = require('./routes/authRoutes');
const dotenv = require('dotenv');
const cors = require('cors');

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Credentials': true
}

dotenv.config();

const app = express();
app.use(cors(headers));
const PORT = process.env.PORT || 3000;

app.use(express.json());

// app.use("/payment", payment_router)
app.use('/auth', authRoutes);
app.use("/add-visitor-info", register_info);

app.listen(PORT, () => {
  connectDB();
  console.log(`Server running on http://localhost:${PORT}`);
});