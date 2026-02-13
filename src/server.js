const express = require('express');
const registeration_router = require("./routes/register.routes");
const { connectDB } = require("./config/db");
const authRoutes = require('./routes/authRoutes');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// app.use("/payment", payment_router)
app.use('/auth', authRoutes);
app.use("/register", registeration_router);

app.listen(PORT, () => {
  connectDB();
  console.log(`Server running on http://localhost:${PORT}`);
});