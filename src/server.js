const express = require('express');
const payment_router = require("./routes/payment.routes")

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use("/payment", payment_router)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});