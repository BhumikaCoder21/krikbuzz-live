import { createServer } from "node:http";
import { createApp } from "./app.js";

const port = Number(process.env.PORT) || 4000;
const server = createServer(createApp());

server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
