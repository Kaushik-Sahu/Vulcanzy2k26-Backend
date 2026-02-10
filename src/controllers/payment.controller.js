export const createOrder = async (req, res) => {
    const { amount } = req.body;
    res.status(201).send("Created order for " + amount);
}

export const verifyPayment = async (req, res) => {
    const { id } = req.body;
    res.send("Verified id: " + id);
}