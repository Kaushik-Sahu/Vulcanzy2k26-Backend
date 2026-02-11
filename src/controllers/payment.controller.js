const payment_service = require("../services/razorpay.service");

export const createOrder = async (req, res) => {
    try {
        const { amount } = req.body;
        const order = await payment_service.createOrder(amount);
        res.status(201).json(order);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

export const verifyPayment = async (req, res) => {
    const { id } = req.body;
    res.send("Verified id: " + id);
}