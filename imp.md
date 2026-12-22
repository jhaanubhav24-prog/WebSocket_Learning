1. 1. [SERVER]  Port 8080 par intezaar...
	• Server ke OS RAM mein ek LISTEN socket ban gaya.
2. 2. [CLIENT] Server se judne ki koshish...
	• Client ke OS RAM mein ek socket bana, TCP 3-way handshake hua, aur Upgrade: websocket header wali HTTP request server par gayi.
3. 3. [SERVER] Ek naya client jud gaya!
	• Server ne 101 Switching Protocols wapas bheja. Server ke OS Socket Table mein is client ke liye ek naya ESTABLISHED socket (clientSocket) ban gaya.
4. 4. [CLIENT] Connection jud gaya!
	• Client ko 101 milte hi uska socket.on("open") chala aur usne "Hello Server, kaise ho?" bytes mein bhej diya.
5. 5. [SERVER] Client ka message mila...
	• Server ke clientSocket ke Receive Buffer mein bytes aaye ➔ toString("utf8") ne unhe wapas text banaya ➔ aur clientSocket.send(...) se reply wapas bheja.
6. 6. [CLIENT] Server ka jawab aaya...
	• Client ke socket.on("message") ne reply padha aur socket.close() chala kar TCP FIN packet bhej diya.
7. 7. [SERVER] Client ne connection band kar diya.
	• Dono taraf ke OS Socket Tables se yeh entry delete ho gayi.