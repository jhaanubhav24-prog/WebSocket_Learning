import { WebSocketServer } from "ws";

// 1. OS ke RAM mein Listening Socket banao (Port 8080 par)
const wss = new WebSocketServer({ port: 8080 });
console.log("1. [SERVER] Port 8080 par intezaar kar raha hai...");

// 2. Jab koi Client HTTP Upgrade karke connect hoga, tab yeh chalega
wss.on("connection", (clientSocket) => {
  console.log("3. [SERVER] Ek naya client jud gaya! Socket table mein entry bani.");


   clientSocket.send(`Server ne suna Pahle hi....:`);
  
  // 3. Jab is client se koi message aayega
  clientSocket.on("message", (rawData) => {
    const text = rawData.toString("utf8");
    console.log("5. [SERVER] Client ka message mila:", text);

    // 4. Server usi client ko wapas reply bhej raha hai
    clientSocket.send(`Server ne suna: "${text}"`);
  });

  // 5. Jab client connection band karega
//   clientSocket.on("close", () => {
//     console.log("7. [SERVER] Client ne connection band kar diya.");
//   });
});
