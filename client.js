import WebSocket from "ws";

// 1. Client apna Socket banata hai aur HTTP Upgrade request bhejta hai
console.log("2. [CLIENT] Server se judne ki koshish kar raha hoon...");
const socket = new WebSocket("ws://localhost:8080");

// 2. Jab Server '101 Switching Protocols' bhej dega (Connection Ready)
socket.on("open", () => {
  console.log("4. [CLIENT] Connection jud gaya! Ab message bhej raha hoon...");
  socket.send("Hello Server, kaise ho?");
});

// 3. Jab Server apni marzi se koi message bhejega
socket.on("message", (rawData) => {
  console.log("6. [CLIENT] Server ka jawab aaya:", rawData.toString("utf8"));

  // Kaam khatam hone par connection band karte hain
  socket.close();
});
