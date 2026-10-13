import http from "node:http";
import app, { handleUpgrade } from "./src/app.js";

const server = http.createServer(app);

server.on("upgrade", handleUpgrade);

server.listen(3000, "0.0.0.0", () => {
    console.log("sandbox router is running on port 3000");
});