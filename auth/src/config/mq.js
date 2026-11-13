import "dotenv/config";
import amqplib from "amqplib";

const QUEUE = "auth_notification_queue";

let connection = null;
let channel = null;
let connecting = null;

async function connectRabbitMQ() {
    if (channel) return channel;

    // Prevent multiple simultaneous connections
    if (connecting) return connecting;

    connecting = (async () => {
        try {
            const conn = await amqplib.connect(
                process.env.RABBITMQ_URL
            );

            connection = conn;

            conn.on("error", (error) => {
                console.error("RabbitMQ connection error:", error.message);
            });

            conn.on("close", () => {
                console.log("RabbitMQ connection closed.");

                connection = null;
                channel = null;
            });

            const ch = await conn.createChannel();

            ch.on("error", (error) => {
                console.error("RabbitMQ channel error:", error.message);
            });

            ch.on("close", () => {
                console.log("RabbitMQ channel closed.");
                channel = null;
            });

            await ch.assertQueue(QUEUE, {
                durable: true,
            });

            channel = ch;

            console.log("RabbitMQ connected successfully.");

            return channel;

        } catch (error) {
            connection = null;
            channel = null;

            console.error("RabbitMQ connection failed:", error.message);

            throw error;

        } finally {
            connecting = null;
        }
    })();

    return connecting;
}

export async function sendAuthNotification(message) {
    try {
        const ch = await connectRabbitMQ();

        const sent = ch.sendToQueue(
            QUEUE,
            Buffer.from(JSON.stringify(message)),
            {
                persistent: true,
            }
        );

        if (!sent) {
            await new Promise((resolve, reject) => {
                ch.once("drain", resolve);
                ch.once("error", reject);
            });
        }

        console.log("Auth notification queued successfully.");

    } catch (error) {
        console.error(
            "Failed to send auth notification:",
            error.message
        );

        throw error;
    }
}