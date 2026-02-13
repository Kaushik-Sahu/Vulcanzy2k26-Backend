const mongoose = require("mongoose");
require('dotenv').config();

const connectDB = async () => {
    try {
        const connection = await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected MongoDB..." + connection.connection.host);
    }
    catch(e) {
        console.log("Error connecting : " + e);
        process.exit(1);
    }
}

module.exports = { connectDB };