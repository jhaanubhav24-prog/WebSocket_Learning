# Poora Lifecycle Example: Chain ka Banna aur TCP Khatam Hone par Teeno ka Khatam Hona

Maan lo **Rahul (Laptop: 192.168.1.5)** apne ghar ke router **(49.36.1.10)** se hokar Zomato Chat Server **(13.232.10.50:8080)** se baat karta hai.

---

## Phase 1: Connection Judne Par (Teeno Entries Banti Hain)

Jaise hi TCP 3-way handshake poora hota hai, 3 alag-alag devices ki RAM mein yeh 3 entries banti hain:

1. **Rahul ke Windows Laptop (Client OS Socket Table)**

   ```text
   192.168.1.5 : 51001 ↔ 13.232.10.50 : 8080 | ESTABLISHED
   ```

2. **Ghar ke Router (NAT Table RAM)**

   ```text
   192.168.1.5 : 51001 ➔ 49.36.1.10 : 62001 (Active Timer: 300s)
   ```

3. **AWS Server (Server OS Socket Table)**

   ```text
   13.232.10.50 : 8080 ↔ 49.36.1.10 : 62001 | ESTABLISHED
   ```

---

## Phase 2: Communication (Jab Tak Baat Chalti Hai)

- Rahul **"Order kahan pahuncha?"** bhejta hai  
  - Client Socket se nikalta hai  
  - Router NAT se translate hota hai  
  - Server Socket mein jata hai

- Server **"5 minute mein aa raha hai"** reply bhejta hai  
  - Server Socket se nikalti hai  
  - Router NAT se wapas Private IP bankar aati hai  
  - Client Socket mein jaati hai

---

## Phase 3: TCP Khatam Hone Par (`socket.close()` / FIN Packet)

Jab Rahul chat band karta hai, to TCP 4-way handshake chalta hai:

```text
FIN ➔ ACK ➔ FIN ➔ ACK
```

Aur teeno jagah se entries saaf ho jaati hain:

1. **Client OS Socket Table**
   - Entry pehle `TIME_WAIT` mein jaati hai (30-60 sec security ke liye).
   - Phir RAM se delete ho jaati hai.

2. **Router NAT Table**
   - Router FIN packet dekhte hi, ya idle timeout ke baad, `62001` port wali mapping RAM se delete kar deta hai.

3. **Server OS Socket Table**
   - Server FD 4 (`49.36.1.10 : 62001`) RAM se delete kar deta hai.
   - Sirf LISTENING wala FD 3 bacha rehta hai naye logon ke liye.

---

# 1. Layers ka Correction (TCP Handshake vs TLS Handshake)

## TCP 3-Way Handshake ke Waqt (4 Layers)

Bilkul sahi! Is waqt sirf neeche ki 4 layers kaam karti hain (Application/TLS ka koi data nahi hota):

```text
TCP ➔ Network (IP) ➔ Data Link (MAC Frame) ➔ Physical
```

## TLS Handshake ke Waqt (5 Layers - TLS + 4 Layers)

TLS handshake ke waqt `ClientHello`, `Certificate`, aur `Key Exchange` ke messages bheje jaate hain.

Yeh messages TLS Layer par bante hain, aur phir neeche ki 4 layers se guzarte hain:

```text
TLS ➔ TCP ➔ Network (IP) ➔ Data Link ➔ Physical
```

## NAT Table & Same Port Rule (100% Sahi)

- Pehle SYN packet par router ki NAT table mein entry banti hai:
  - `Private IP:Port ➔ Public IP:Port`

- SYN-ACK, ACK, TLS Handshake, aur baad ke saare Request/Response packets sab usi NAT entry ko reuse aur refresh karte hain.

- Har packet par wahi same source port aur destination port ka TCP header lagta hai.

---

# 2. Ek Website se 6 Parallel Connections

Maan lo tumhara laptop **(192.168.1.5)** ek hi website `https://shop.com` **(13.232.10.50:443)** se ek saath 6 images/APIs mangwata hai.

Browser OS ko bolta hai:

> "6 alag sockets banao"

OS har socket ko ek alag random local port deta hai:

| Connection | Laptop Socket (Private IP : Port) | Router NAT Table (Public IP : Port) | Server Socket (Server IP : Port) | Kaam |
|---|---|---|---|---|
| Conn 1 | 192.168.1.5 : 51001 | 49.36.1.10 : 62001 | 13.232.10.50 : 443 | GET /profile |
| Conn 2 | 192.168.1.5 : 51002 | 49.36.1.10 : 62002 | 13.232.10.50 : 443 | GET /products |
| Conn 3 | 192.168.1.5 : 51003 | 49.36.1.10 : 62003 | 13.232.10.50 : 443 | GET /cart |
| Conn 4 | 192.168.1.5 : 51004 | 49.36.1.10 : 62004 | 13.232.10.50 : 443 | GET /banner.jpg |
| Conn 5 | 192.168.1.5 : 51005 | 49.36.1.10 : 62005 | 13.232.10.50 : 443 | GET /logo.png |
| Conn 6 | 192.168.1.5 : 51006 | 49.36.1.10 : 62006 | 13.232.10.50 : 443 | GET /offers |

Server ka IP **(13.232.10.50)** aur port **(443)** chahe 6 ke 6 mein same ho, lekin tumhare laptop ke 6 alag-alag ports **(51001 se 51006)** aur NAT table mein 6 alag-alag entries banne ki wajah se 6 requests ek saath parallel jaati hain aur bina mix hue wapas aati hain!

---

# 3. TCP + TLS Handshake ke Baad Upgrade: WebSocket Header Kaun Bhejta Hai? (Apne Aap ya Humein Likhna Padta Hai?)

Yeh **Browser / ws Library APNE AAP (automatically)** bhejti hai—humein manually header nahi likhna padta!

Jab tum apne code mein sirf itna likhte ho:

```javascript
const socket = new WebSocket("wss://https://shop.com");
```

Toh tumhare is 1 line ke code ke peeche **Browser / ws library 4 kaam khud-ba-khud** kar deti hai:

1. **TCP 3-Way Handshake** karti hai:

   ```text
   SYN ➔ SYN-ACK ➔ ACK
   ```

2. **TLS Handshake** karti hai (Encryption lagati hai).

3. **HTTP Upgrade Request** khud banakar bhejti hai:

   ```http
   GET / HTTP/1.1
   Host: https://shop.com
   Connection: Upgrade
   Upgrade: websocket
   Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==
   ```

4. Server ka **101 Switching Protocols** response padhti hai aur jab sab ready ho jata hai, tab tumhara `socket.on("open", () => { ... })` function chala deti hai.

Sirf tabhi humein custom header likhna padta hai jab hum koi extra cheez bhejna chahein, jaise authentication ke liye:

```text
Authorization: Bearer <token>
```
