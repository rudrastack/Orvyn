import mongoose from "mongoose";
import "dotenv/config";

export const  connectDB = async()=>{
    try {
        await mongoose.connect(process.env.AUTH_MONGO_URI);
        console.log("Database connected");
    } catch (error) {
        console.log("Database connection failed:",error);
        process.exit(1);
    }
}