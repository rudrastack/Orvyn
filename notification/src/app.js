import express from "express";
import morgan from "morgan";
import emailService from "./email.js";
const { sendEmail } = emailService;
import { buildAuthNotificationEmail } from "./templates/authEmail.js";
import channel from "./mq.js";

const app = express();

app.use(morgan("dev"));
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Hello From Notification service",
    });
});

app.get("/_status/healthz", (req, res) => {
    res.status(200).json({
        status: "healthy",
        version: "1.0.0",
    });
}
);

app.get("/_status/readyz", (req, res) => {
    res.status(200).json({
        status: "ready",
        version: "1.0.0",
    });
}
);

channel.consume("auth_notification_queue", async (msg) => {
    if (msg !== null) {
        const messageContent = msg.content.toString();
        console.log("Received message from auth_notification_queue:", messageContent);
        try {
            const payload = JSON.parse(messageContent);
            const { action, email, name, timestamp } = payload;

            if (!email) {
                throw new Error("Notification payload missing recipient email");
            }

            const { subject, text, html } = buildAuthNotificationEmail({
                action,
                email,
                name,
                timestamp,
            });

            await sendEmail(email, subject, text, html);
            channel.ack(msg);
        } catch (error) {
            console.error("Error processing message:", error);
            channel.nack(msg, false, false); // Reject the message and do not requeue
        }

    } else {
        console.log("No message received from auth_notification_queue");
    }
});

export default app;