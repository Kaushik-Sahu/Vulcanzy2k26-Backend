// const payment_service = require("../services/razorpay.service");

// const createOrder = async (req, res) => {
//     try {
//         const { amount } = req.body;
//         const order = await payment_service.createOrder(amount);
//         res.status(201).json(order);
//     } catch (err) {
//         res.status(500).json({ error: err.message });
//     }
// }

// const verifyPayment = async (req, res) => {
//     const { id } = req.body;
//     res.send("Verified id: " + id);
// }

// module.exports = {createOrder, verifyPayment};