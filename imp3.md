# 5 Users ka Real-Life Example

Chalo 5 Users **(Rahul, Priya, Amit, Neha, Vikas)** ka ek poora real-life example dekhte hain, jisme teeno jagah:

- Client Socket Table
- Router NAT Table
- Server Socket Table

ke IPs aur Ports bilkul saaf dikhenge:

- **Server (AWS par Chat App):** Public IP `13.232.10.50` (Port `8080`)
- **Ghar 1 (Rahul aur Priya ek hi Wi-Fi par):** Router Public IP `49.36.1.10`
- **Ghar 2 (Amit apne Wi-Fi par):** Router Public IP `103.21.4.8`
- **Mobile Network (Neha 5G par):** Carrier NAT Public IP `182.64.9.2`
- **Office Wi-Fi (Vikas):** Office Router Public IP `27.55.12.9`

---

## 1. Client Side ke OS Socket Tables (Har User ke Device Mein)

Har user ke device ke OS ko sirf apna Private IP aur Server ka Public IP pata hota hai:

| User | Device ke OS Socket Table Mein Entry (Local Private IP:Port ↔ Server Public IP:Port) |
|---|---|
| Rahul (Laptop) | `192.168.1.5 : 51001 ↔ 13.232.10.50 : 8080` (ESTABLISHED) |
| Priya (Phone - Same Wi-Fi) | `192.168.1.8 : 51001 ↔ 13.232.10.50 : 8080` (ESTABLISHED) |
| Amit (Laptop) | `192.168.0.12 : 49200 ↔ 13.232.10.50 : 8080` (ESTABLISHED) |
| Neha (Mobile 5G) | `10.120.4.15 : 38100 ↔ 13.232.10.50 : 8080` (ESTABLISHED) |
| Vikas (Office PC) | `172.16.5.20 : 60110 ↔ 13.232.10.50 : 8080` (ESTABLISHED) |

**Note:** Dekho Rahul aur Priya dono ke device ne accidental same local port `51001` chuna, par unke Private IPs alag hain.

---

## 2. Beech Mein Router ki NAT Table (Ghar 1 ke Router par)

Jab Rahul aur Priya ka packet Ghar 1 ke Router `(49.36.1.10)` se bahar nikalta hai, toh Router unke Private IP ko hata kar apna Public IP aur naya Public Port lagata hai:

| Ghar ka Private IP : Port | Internet ka Public IP : Port (NAT) | Server IP : Port |
|---|---|---|
| `192.168.1.5 : 51001` (Rahul) | `49.36.1.10 : 62001` | `13.232.10.50 : 8080` |
| `192.168.1.8 : 51001` (Priya) | `49.36.1.10 : 62002` | `13.232.10.50 : 8080` |

Isi tarah Amit, Neha, aur Vikas ke routers/towers bhi apna-apna Public IP:Port lagate hain.

---

## 3. Server Side ka OS Socket Table (`13.232.10.50` par)

Server ko kabhi bhi kisi user ka Private IP `(192.168.x.x)` dikhai nahi deta.

Server ke Socket Table mein sirf Routers ke Public IP + NAT Ports hi save hote hain:

| Socket ID (FD) | Local (Server IP : Port) | Remote (Router Public IP : NAT Port) | State | Asli User |
|---|---|---|---|---|
| FD 3 | `13.232.10.50 : 8080` | `* : *` | LISTEN | Gatekeeper |
| FD 4 | `13.232.10.50 : 8080` | `49.36.1.10 : 62001` | ESTABLISHED | Rahul |
| FD 5 | `13.232.10.50 : 8080` | `49.36.1.10 : 62002` | ESTABLISHED | Priya |
| FD 6 | `13.232.10.50 : 8080` | `103.21.4.8 : 49200` | ESTABLISHED | Amit |
| FD 7 | `13.232.10.50 : 8080` | `182.64.9.2 : 55120` | ESTABLISHED | Neha |
| FD 8 | `13.232.10.50 : 8080` | `27.55.12.9 : 60110` | ESTABLISHED | Vikas |

---

## Isse Kya Saaf Hua?

- **Client Socket Table:** Apna Private IP + Server ka Public IP rakhta hai.
- **Router NAT Table:** Private IP ko Public IP mein translate karta hai.
- **Server Socket Table:** Router ka Public IP + Apna Server IP rakhta hai.
- Reply bhejte waqt Server isi Public IP:Port par bhejta hai.
- Router usse wapas Private IP mein badal kar sahi user ko de deta hai.

Ek client aur server ke beech 3 cheezon ki ek chain (kadhi) banti hai:

```text
Client OS Socket ↔ Router NAT Table Entry ↔ Server OS Socket
```

Jab tak TCP connection zinda hai, yeh teeno entries RAM mein rehti hain.

Jaise hi TCP connection band hota hai, teeno jagah se yeh entries delete (khatam) ho jaati hain.

---

# 1. Windows par Live OS Socket Table Kaise Dekhein?

Apne Windows laptop par Command Prompt (CMD) ya PowerShell kholo aur yeh command chalao:

```cmd
netstat -ano | findstr 8080
```

Agar tumhara Node.js server port `8080` par chal raha hai toh `8080` likho.

Nahi toh sirf:

```cmd
netstat -ano
```

chala kar saare active sockets dekh sakte ho.

## Windows Terminal par Kuch Aisa Output Dikhega

```text
Proto  Local Address          Foreign Address        State           PID
TCP    0.0.0.0:8080           0.0.0.0:0              LISTENING       14520
TCP    127.0.0.1:8080         127.0.0.1:54321        ESTABLISHED     14520
TCP    127.0.0.1:54321        127.0.0.1:8080         ESTABLISHED     14520
```

- **LISTENING:** Yeh tumhara Gatekeeper socket hai (FD 3).
- **ESTABLISHED:** Yeh Client aur Server ke beech bana active socket hai.
- **PID (14520):** Yeh tumhare Node.js program ka Process ID hai.
- Task Manager mein `14520` check karoge toh `node.exe` dikhega.

---

# 2. Poora Lifecycle Example: Chain ka Banna aur TCP Khatam Hone par Teeno ka Khatam Hona

Maan lo **Rahul (Laptop 192.168.1.5)** apne Ghar ke Router `(49.36.1.10)` se hokar Zomato Chat Server `(13.232.10.50:8080)` se baat karta hai.

## Phase 1: Connection Judne Par (Teeno Entries Banti Hain)

Jaise hi TCP 3-way handshake poora hota hai, 3 alag-alag devices ki RAM mein yeh 3 entries banti hain:

1. **Rahul ke Windows Laptop (Client OS Socket Table):**

   ```text
   192.168.1.5 : 51001 ↔ 13.232.10.50 : 8080 | ESTABLISHED
   ```

2. **Ghar ke Router (NAT Table RAM):**

   ```text
   192.168.1.5 : 51001 ➔ 49.36.1.10 : 62001 (Active Timer: 300s)
   ```

3. **AWS Server (Server OS Socket Table):**

   ```text
   13.232.10.50 : 8080 ↔ 49.36.1.10 : 62001 | ESTABLISHED
   ```

## Phase 2: Communication (Jab Tak Baat Chalti Hai)

- Rahul `"Order kahan pahuncha?"` bhejta hai
  - Client Socket se nikal kar
  - Router NAT se translate hokar
  - Server Socket mein jata hai

- Server `"5 minute mein aa raha hai"` reply bhejta hai
  - Server Socket se nikal kar
  - Router NAT se wapas Private IP bankar
  - Client Socket mein aata hai

## Phase 3: TCP Khatam Hone Par (`socket.close()` / FIN Packet)

Jab Rahul chat band karta hai, toh TCP 4-way handshake chalta hai:

```text
FIN ➔ ACK ➔ FIN ➔ ACK
```

Aur teeno jagah se entries saaf ho jaati hain:

1. **Client OS Socket Table:** Entry pehle `TIME_WAIT` mein jaati hai (30-60 sec security ke liye) aur phir RAM se delete.
2. **Router NAT Table:** Router FIN packet dekhte hi (ya idle timeout ke baad) `62001` port wali mapping RAM se delete kar deta hai.
3. **Server OS Socket Table:** Server FD 4 `(49.36.1.10 : 62001)` ko RAM se delete kar deta hai.
   - Sirf LISTENING wala FD 3 bacha rehta hai naye logon ke liye.

---

# 1. Layers ka Correction (TCP Handshake vs TLS Handshake)

## TCP 3-Way Handshake ke Waqt (4 Layers)

Bilkul sahi! Is waqt sirf neeche ki 4 layers kaam karti hain:

```text
TCP ➔ Network (IP) ➔ Data Link (MAC Frame) ➔ Physical
```

Application/TLS ka koi data nahi hota.

## TLS Handshake ke Waqt (5 Layers - TLS + 4 Layers)

TLS Handshake ke waqt `ClientHello`, `Certificate`, aur `Key Exchange` ke messages bheje jaate hain.

Yeh messages TLS Layer par bante hain, aur phir neeche ki 4 layers se guzarte hain:

```text
TLS ➔ TCP ➔ Network (IP) ➔ Data Link ➔ Physical
```

## NAT Table & Same Port Rule (100% Sahi)

- Pehle SYN packet par Router ki NAT table mein entry banti hai:

  ```text
  Private IP:Port ➔ Public IP:Port
  ```

- SYN-ACK, ACK, TLS Handshake, aur baad ke saare Request/Response packets sab usi NAT entry ko reuse aur refresh karte hain.
- Har packet par wahi same Source Port aur Destination Port ka TCP header lagta hai.

---

# 2. Browser ke 6 Parallel Connections = 6 Alag Local Ports (Example ke Saath)

Maan lo tumhara Laptop `(192.168.1.5)` ek hi website `https://shop.com` `(13.232.10.50:443)` se ek saath 6 images/APIs mangwata hai.

Browser OS ko bolta hai `"6 alag sockets banao"`.

OS har socket ko ek alag random local port deta hai:

| Connection # | Laptop Socket (Private IP : Port) | Router NAT Table (Public IP : Port) | Server Socket (Server IP : Port) | Kaam |
|---|---|---|---|---|
| Conn 1 | `192.168.1.5 : 51001` | `49.36.1.10 : 62001` | `13.232.10.50 : 443` | GET /profile |
| Conn 2 | `192.168.1.5 : 51002` | `49.36.1.10 : 62002` | `13.232.10.50 : 443` | GET /products |
| Conn 3 | `192.168.1.5 : 51003` | `49.36.1.10 : 62003` | `13.232.10.50 : 443` | GET /cart |
| Conn 4 | `192.168.1.5 : 51004` | `49.36.1.10 : 62004` | `13.232.10.50 : 443` | GET /banner.jpg |
| Conn 5 | `192.168.1.5 : 51005` | `49.36.1.10 : 62005` | `13.232.10.50 : 443` | GET /logo.png |
| Conn 6 | `192.168.1.5 : 51006` | `49.36.1.10 : 62006` | `13.232.10.50 : 443` | GET /offers |

Dekho: Server ka IP `(13.232.10.50)` aur Port `(443)` chahe 6 ke 6 mein same ho, lekin tumhare laptop ke 6 alag-alag Ports `(51001 se 51006)` aur NAT table mein 6 alag-alag entries banne ki wajah se 6 requests ek saath parallel jaati hain aur bina mix hue wapas aati hain!

---

# 3. TCP + TLS Handshake ke Baad Upgrade: WebSocket Header Kaun Bhejta Hai? (Apne Aap ya Humein Likhna Padta Hai?)

Yeh **Browser / ws Library APNE AAP (automatically)** bhejti hai—humein manually header nahi likhna padta!

Jab tum apne code mein sirf itna likhte ho:

```javascript
const socket = new WebSocket("wss://https://shop.com");
```

Toh tumhare is 1 line ke code ke peeche Browser / ws library 4 kaam khud-ba-khud kar deti hai:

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

4. Server ka **101 Switching Protocols** response padhti hai aur jab sab ready ho jata hai, tab tumhara:

   ```javascript
   socket.on("open", () => {
       // ...
   });
   ```

   function chala deti hai.

Sirf tabhi humein custom header likhna padta hai jab hum koi extra cheez bhejna chahein.

Jaise authentication ke liye:

```http
Authorization: Bearer <token>
```


----

# 4. Live Windows OS Socket Table ka Output

Waah! Tumne bilkul live apne Windows OS ke RAM ka Socket Table pakad liya hai!

Jo theory hum abhi tak padh rahe the, `netstat` ne uska asli saboot tumhari screen par dikha diya hai.

Chalo is output ki ek-ek line ko bilkul beginner style mein decode karte hain.

## 1. Tumhare Output ka Line-by-Line Matlab

Abhi tumhara Server aur Client dono ek hi Windows laptop par chal rahe hain, isliye dono ke sockets ek hi table mein dikh rahe hain.

### A) Jab Sirf Server Chalu Hua (`node server.mjs`)

```text
TCP    0.0.0.0:8080           0.0.0.0:0              LISTENING       16604
TCP    [::]:8080              [::]:0                 LISTENING       16604
```

- **16604 (PID):** Yeh tumhare Server wale `node.exe` ka Process ID hai.
- **0.0.0.0:8080 aur [::]:8080:** Server ne IPv4 `(0.0.0.0)` aur IPv6 `([::])` dono par port `8080` ka Gatekeeper (Listening Socket) khol diya hai.
- **0.0.0.0:0:** Iska matlab abhi koi client juda nahi hai `(*:*)`.

### B) Jab Client Connect Hua (`node client.mjs`)

```text
TCP    [::1]:8080             [::1]:58815            ESTABLISHED     16604
TCP    [::1]:58815            [::1]:8080             ESTABLISHED     31824
```

- **[::1] kya hai?** Yeh IPv6 ka localhost `(127.0.0.1)` hai.
- Kyunki dono ek hi laptop par hain, isliye Local aur Foreign dono `[::1]` dikh rahe hain.
- **Pehli Line (PID 16604 - Server ka Socket):** Server ke port `8080` ne Client ke port `58815` se haath mila liya `(ESTABLISHED)`.
- **Doosri Line (PID 31824 - Client ka Socket):** `31824` tumhare Client wale `node.exe` ka Process ID hai.
- OS ne client ko random port `58815` diya, aur woh Server ke `8080` se jud gaya.

### C) Jab Client Side Close Kiya (`socket.close()`)

```text
TCP    [::1]:8080             [::1]:62225            TIME_WAIT       0
TCP    [::1]:62225            [::1]:8080             TIME_WAIT       0
```

- **TIME_WAIT kya hai?** Jab connection band hota hai `(FIN ➔ ACK)`, toh OS turant us port `(62225)` ko delete nahi karta.
- Balki 30 se 60 second ke liye `TIME_WAIT` (cooling period) mein rakhta hai.
- Iska maksad purane bhatke hue packet ko kisi naye connection mein mix hone se bachana hai.
- **PID 0 kyun ho gaya?** Kyunki tumhara Client program `(node.exe)` band ho kar mar chuka hai.
- Ab us socket ka koi malik program nahi bacha.
- Bas OS Kernel apni safai poori hone tak usko `TIME_WAIT` mein hold karke baitha hai.
- 60 second baad yeh line apne aap gayab ho jayegi.

---

## 2. Local vs Production Mein Kya Dikhega? (Table Comparison)

Jab tum is server ko AWS / Cloud (Production) par daaloge, toh wahan client tumhare server par nahi hoga.

Client apne ghar ke Wi-Fi se aayega, aur tumhe Client ka Router Public IP + Port saaf dikhega!

| Column | Abhi (Local Laptop par) | Production Server (AWS / Cloud par) |
|---|---|---|
| Proto | TCP | TCP |
| Local Address (Server) | `[::1]:8080` (Localhost) | `172.31.10.5:8080` (Server ka IP + Port) |
| Foreign Address (Client) | `[::1]:58815` (Same Laptop) | `49.36.120.10:62001` (Client Router ka Public IP + NAT Port) |
| State | ESTABLISHED | ESTABLISHED |
| PID | `16604` (Server Node.js) | `16604` (Server Node.js - Client ka PID nahi dikhega kyunki woh alag computer hai) |

### Production Mein `netstat` Output Kaisa Dikhega (3 Users ke Saath)

```text
Proto  Local Address          Foreign Address        State           PID
TCP    0.0.0.0:8080           0.0.0.0:0              LISTENING       16604
TCP    172.31.10.5:8080       49.36.120.10:62001     ESTABLISHED     16604   <-- Rahul (Jio Wi-Fi)
TCP    172.31.10.5:8080       103.21.55.12:49210     ESTABLISHED     16604   <-- Priya (Airtel)
TCP    172.31.10.5:8080       182.64.9.2:55120       ESTABLISHED     16604   <-- Amit (5G)
```

**Note:** AWS EC2 par Local Address mein AWS ka internal VPC IP `172.31.x.x` dikhta hai.

Kyunki AWS ka Internet Gateway bahar se aane wale Public IP ko EC2 ke private IP par map karta hai.

Lekin Foreign Address mein tumhe user ke Router ka asli Public IP + NAT Port bilkul saaf dikhega.

---

# 5. Private aur Public IP: NIC ke Hisaab se Local Address

Jis OS mein socket table ban raha hai, uske Local Address mein wahi IP dikhega jo us computer ke Network Card (NIC) ko mila hua hai.

Yeh IP chahe **Private IP** ho ya **Public IP** ho.

Chalo Private IP ki fixed ranges aur `172.x.x.x` vs `193.x.x.x` ka fark aasaan table se samajhte hain.

## 1. Duniya Mein Sirf 3 Ranges Hi Private IP Hoti Hain (IANA Standard)

Internet par har device ko alag Public IP dena mushkil tha.

Isliye engineers ne 3 fixed IP ranges ko Private ghoshit kar diya:

| Class | Private IP Range | Kahan Use Hota Hai? (Real-Life Example) |
|---|---|---|
| Class A | `10.0.0.0` se `10.255.255.255` (`10.x.x.x`) | Mobile Data (Jio/Airtel 4G/5G), Bade Offices, aur Cloud Networks (GCP/Azure) |
| Class B | `172.16.0.0` se `172.31.255.255` (`172.16` se `172.31`) | AWS EC2 Servers (VPC), Docker Containers, aur University Campuses |
| Class C | `192.168.0.0` se `192.168.255.255` (`192.168.x.x`) | Ghar ke Wi-Fi Routers aur Mobile Hotspots |

Agar koi IP in 3 ranges ke andar hai, toh woh Private IP hota hai.

---

## 2. Tumhara Sawaal: 172. aur 193. Private IP Hain Kya?

### 172.x.x.x

Dhyaan dena yahan trap hai:

- Agar IP `172.16.x.x` se `172.31.x.x` ke beech hai, jaise AWS ka `172.31.10.5`, toh woh **Private IP** hai.
- Agar IP `172.32.x.x` ya `172.15.x.x` hai, jaise T-Mobile US ka `172.56.x.x`, toh woh **Public IP** hai.
- Sirf `172.16` se `172.31` tak ki range private hai.

### 193.x.x.x

`193.x.x.x` Private range mein nahi aata.

Yeh hamesha ek **Public IP** hota hai, jo mostly European countries/servers ko milta hai.

**Note:** `192.168.x.x` Private hota hai, lekin `193.x.x.x` Private nahi hota.

---

## 3. Socket Table Mein Local Address Mein Kya Dikhega? (Public vs Private)

Jis machine (OS) par tum `netstat` chala rahe ho, uske Network Card (NIC) ko jo IP assign hai, wahi Socket Table mein dikhega.

### Ghar ke Laptop par

- Wi-Fi router ne laptop ko `192.168.1.5` diya hai.
- Socket Table mein Local Address:

  ```text
  192.168.1.5:51001
  ```

- Yeh **Private IP** hai.

### AWS EC2 Server par

- AWS server ke network card ko internal VPC IP `172.31.10.5` milta hai.
- AWS ka bahari gateway use Public IP `13.232.10.50` se jodta hai.
- Socket Table mein Local Address:

  ```text
  172.31.10.5:8080
  ```

- Yeh **Private IP** hai.

### DigitalOcean / Direct Public VPS par

- Server ke network card ko seedha Public IP `139.59.20.15` milta hai.
- Socket Table mein Local Address:

  ```text
  139.59.20.15:8080
  ```

- Yeh **Public IP** hai.

---

# 6. Multiple Connections ke Packets Mix Kyun Nahi Hote?

Ek hi program, jaise Chrome Browser ya Node.js app, ke andar jab 4 connections ke packets ek saath wapas aate hain, toh woh mix nahi hote.

OS har socket ko alag cheezein deta hai:

- Ek alag **File Descriptor (FD Number)**
- Ek alag **Receive Buffer** (RAM ka alag dabba)

Program ek hi hota hai, par us ek program ke paas 4 alag-alag darwaze (File Descriptors) hoti hain.

Isliye ek darwaze ka saaman doosre darwaze mein kabhi nahi ghusta.

---

## 1. Laptop ke OS RAM Mein 4 Alag Dabbe (Receive Buffers)

Maan lo tumhare ek hi Chrome Browser ne 3 APIs ek saath call ki hain:

| Request | Local Port | OS ne Diya FD | RAM Buffer |
|---|---:|---:|---|
| GET /profile | 51001 | FD 11 | Receive Buffer #1 |
| GET /orders | 51002 | FD 12 | Receive Buffer #2 |
| GET /cart | 51003 | FD 13 | Receive Buffer #3 |

---

## 2. Jab Packets Wapas Aate Hain, Toh Mix Kyun Nahi Hote?

Maan lo teeno APIs ki body badi hai aur unke packets internet se aage-peeche mix hokar tumhare laptop ke Wi-Fi card par aate hain:

1. Pehle Orders ka Packet 1 aaya: Destination Port `51002`
2. Phir Profile ka Packet 1 aaya: Destination Port `51001`
3. Phir Cart ka Packet 1 aaya: Destination Port `51003`
4. Phir Orders ka Packet 2 aaya: Destination Port `51002`

Ab dekho OS Kernel aur Chrome isko kaise alag-alag rakhte hain.

---

### Step A: OS Kernel (Port Number se Sorting)

1. Jaise hi Destination Port `51002` wala packet aata hai:
   - OS Kernel Socket Table dekhta hai.
   - Us packet ko seedha FD 12 ke Receive Buffer mein daalta hai.

2. Jaise hi Destination Port `51001` wala packet aata hai:
   - OS usko FD 11 ke Receive Buffer mein daalta hai.

3. Jaise hi Destination Port `51003` wala packet aata hai:
   - OS usko FD 13 ke Receive Buffer mein daalta hai.

OS level par hi teeno bodies alag-alag RAM buffers mein ikattha ho jaati hain.

Mix hone ka koi chance nahi hota.

---

### Step B: Ek Hi Program (Chrome / Node.js) ke Andar Pehchan

Ab Chrome (ek hi program) ke andar 3 alag-alag JS Promises / Callbacks wait kar rahe hain:

- `fetch('/profile')` wala code sirf FD 11 ko listen kar raha hai.
- `fetch('/orders')` wala code sirf FD 12 ko listen kar raha hai.
- `fetch('/cart')` wala code sirf FD 13 ko listen kar raha hai.

---

# 7. File Descriptor (FD Number)

File Descriptor ek simple integer number hai, jaise `3`, `4`, `5`, ya `12`.

OS har khule hue Socket ya File ko ek ID card ki tarah yeh number deta hai.

Isko bilkul aasaan bhasha mein samajhte hain.

---

## 1. FD Number Ki Zaroorat Kyun Padi?

- OS Kernel ke paas RAM mein asli Socket structure hota hai:
  - IP
  - Port
  - Send Buffer
  - Receive Buffer
- Tumhara code, jaise Node.js ya Chrome, is structure ko directly access nahi kar sakta.
- Yeh security ke liye hota hai.

Jab tumhara program OS ko bolta hai `"Ek naya socket banao"`:

- OS RAM mein socket banata hai.
- Tumhare program ko ek token number pakda deta hai.
- Yahi **File Descriptor (FD)** hai.

Ab tumhara code OS ko bolta hai:

```text
Token Number 5 (FD 5) mein yeh data daal do
```

Ya:

```text
Token Number 5 se data padh lo
```

---

## 2. Iska Naam "File" Descriptor Kyun Hai? (Socket Toh Network Hai!)

Linux, Mac, aur Unix systems ka ek golden rule hai:

> **"Everything is a File"**
>
> Har cheez ek file ki tarah treat hoti hai.

Chahe tum:

- Hard disk se `notes.txt` kholo
- Keyboard se input lo
- Network par TCP Socket banao

OS sabko ek hi tarah se number deta hai.

Isliye is number ko **File Descriptor** kehte hain.

**Note:** Windows mein isi concept ko **Socket Handle** kehte hain.

---

## 3. Numbers 0, 1, 2 Kahan Gaye? (3 se Shuru Kyun Hota Hai?)

Har program, jaise Node.js, jab start hota hai, toh pehle 3 numbers already reserve rehte hain:

| FD Number | Matlab |
|---:|---|
| FD 0 | Standard Input (Keyboard) |
| FD 1 | Standard Output (`console.log` - Terminal Screen) |
| FD 2 | Standard Error (`console.error` - Error Screen) |
| FD 3 | Tumhara pehla network socket, jaise LISTEN socket |
| FD 4, 5, 6... | Aane wale naye clients ke sockets |

---

## 4. Node.js Mein Live FD Number Dekhna Chahte Ho?

Agar tum apne server code mein yeh print karoge:

```javascript
clientSocket._socket._handle.fd
```

Toh tumhe OS ka diya hua asli FD number dikh jayega.

Jaise:

```text
14
15
16
```