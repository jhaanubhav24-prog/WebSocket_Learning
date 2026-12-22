# WebSocket Connection ka Poora Process

Maan lo:

- **Client (Tumhara Laptop):** Private IP `192.168.1.5` (Router Public IP `49.36.1.10`)
- **Server (AWS par Chat Server):** Public IP `13.232.10.50` (Port `8080`)
- **Connection URL:** `wss://https://example.com` (Secure WebSocket = TLS ke saath)

---

## Step 1: Server Start Hota Hai (`new WebSocketServer({ port: 8080 })`)

- **Code Level:** Node.js OS ko system call (`socket()`, `bind()`, `listen()`) bhejta hai.
- **OS Kernel (TCP Layer):** Server ke OS RAM mein Socket Table ke andar ek Listening Socket (FD 3) banta hai:

  ```text
  Local: 13.232.10.50:8080 | Remote: *:* | State: LISTEN
  ```

- Abhi koi network packet nahi chala, sirf server taiyar baitha hai.

---

## Step 2: Client Connection Shuru Karta Hai (`new WebSocket("wss://https://example.com")`)

Yahan 4 cheezein ek ke baad ek hoti hain:

### 1. DNS Lookup (Application/OS)

Laptop `https://example.com` ka IP `13.232.10.50` nikalta hai.

### 2. Client Socket + TCP 3-Way Handshake (Transport/IP/Link/Physical)

- Client OS RAM mein ek socket (FD 10, port `54321`) banta hai.
- **TCP Layer:** SYN segment banata hai:

  ```text
  Src Port: 54321
  Dst Port: 8080
  ```

- **IP Layer:** `Src IP: 192.168.1.5`, `Dst IP: 13.232.10.50` lagata hai.
- **Data Link & Physical Layer:** Wi-Fi card ise radio waves banakar Router ko bhejta hai.
- Router NAT Table mein `192.168.1.5:54321` ko `49.36.1.10:61001` mein badal kar Server tak bhejta hai.
- `SYN ➔ SYN-ACK ➔ ACK` poora hote hi TCP connection ban gaya!

### 3. TLS Handshake (Security Layer)

- Abhi TCP ke upar TLS Handshake hota hai.
- Server apna SSL Certificate bhejta hai.
- Dono ek secret Session Key bana lete hain.

### 4. HTTP Upgrade Request (Application Layer)

Browser HTTP text banata hai:

```http
GET / HTTP/1.1
Upgrade: websocket
```

**Layers ka Flow (Neeche ki taraf):**

```text
HTTP Text ➔ TLS (Encrypt kiya) ➔ TCP (Port 8080 lagaya) ➔ IP (IP lagaya) ➔ Data Link (MAC lagaya) ➔ Physical (Signals bankar internet par gaya)
```

---

## Step 3: Server Upgrade Accept Karta Hai (`wss.on("connection", ...)`)

**Layers ka Flow (Upar ki taraf):**

```text
Server ke Wi-Fi/NIC card par signals aate hain
➔ Data Link (MAC check)
➔ IP (IP check)
➔ TCP (Port 8080 aur Client IP 49.36.1.10:61001 dekha)
➔ TLS (Decrypt kiya)
➔ Node.js HTTP Parser ko Upgrade: websocket dikha
```

- **OS Socket Table Change:** Server ka OS FD 3 (Listening) ko chhod kar is client ke liye ek naya ESTABLISHED socket (FD 4) banata hai:

  ```text
  Local: 13.232.10.50:8080
  Remote: 49.36.1.10:61001
  State: ESTABLISHED
  ```

- **Response (101 Switching Protocols):** Server 101 response encrypt karke wapas bhejta hai.
- Ab HTTP protocol khatam!

---

## Step 4: Client Message Bhejta Hai (`socket.send("Hello")`)

- **Application Layer (WebSocket Frame):** Browser "Hello" (5 bytes) ke aage sirf 6-byte ka chhota WebSocket Frame Header (opcode `0x81` + Masking key) lagata hai.
- Koi heavy HTTP headers nahi!

**Layers ka Flow:**

```text
WebSocket Frame ➔ TLS (Encrypt) ➔ TCP (FD 10 ke Send Buffer mein gaya, Seq# laga) ➔ IP ➔ Router NAT (192.168.1.5 ➔ 49.36.1.10) ➔ Server Physical Layer
```

---

## Step 5: Server Message Padhta Hai aur Reply Bhejta Hai (`clientSocket.on("message")`)

### Incoming

Packet Server ke FD 4 socket ke Receive Buffer (RAM) mein aata hai:

- TLS decrypt karta hai.
- ws library frame ko unmask karke `rawData` (Buffer) deti hai.
- `toString("utf8")` se "Hello" banta hai.

### Outgoing

`clientSocket.send("Server ne suna")`:

- Server bina kisi HTTP header ke seedha ek WebSocket Frame banata hai.
- TLS encrypt karta hai.
- FD 4 ke Send Buffer mein daalta hai.
- Internet se hote hue Router NAT (`49.36.1.10:61001 ➔ 192.168.1.5:54321`) ke zariye Laptop ke FD 10 socket par pahunchta hai.

---

## Step 6 & 7: Connection Band Hona (`socket.close()`)

1. **WebSocket Close Frame:** Pehle Client ek Close Frame (`0x88`) bhejta hai (WebSocket layer par).
2. **TCP 4-Way Termination (FIN):**

   ```text
   FIN ➔ ACK
   FIN ➔ ACK
   ```

3. **Cleanup:** Dono OS apne Socket Table se FD 10 aur FD 4 delete kar dete hain, aur Router NAT table se entry hat jaati hai.
