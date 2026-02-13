const express = require('express');
const registeration_router = require("./routes/register.routes");
const { connectDB } = require("./config/db");
const dotenv = require('dotenv');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

dotenv.config();

// app.use("/payment", payment_router)
app.use("/register", registeration_router);

app.listen(PORT, () => {
  connectDB();
  console.log(`Server running on http://localhost:${PORT}`);
});