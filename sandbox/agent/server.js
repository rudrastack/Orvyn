import { httpServer } from "./src/app.js";

const PORT = 3000;

httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Sandbox agent running on port ${PORT}`);
    console.log("Socket.IO endpoint: /socket.io/");
});