const Razorpay = require("razorpay");

const razorpay = new Razorpay({key_id: process.env.RP_KEY_ID, key_secret: process.env.RP_KEY_SECRET});

const createOrder = async (amount) => {
    const options = {
        amount: amount * 100,
        curency: "INR",
        receipt: "receipt_"+Date.now()
    };

    return await razorpay.orders.create(options);
};

module.exports = {createOrder};