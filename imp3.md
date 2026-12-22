Chalo 5 Users (Rahul, Priya, Amit, Neha, Vikas) ka ek poora real-life example dekhte hain, jisme teeno jagah (Client Socket Table, Router NAT Table, aur Server Socket Table) ke IPs aur Ports bilkul saaf dikhenge:
• Server (AWS par Chat App): Public IP 13.232.10.50 (Port 8080)
• Ghar 1 (Rahul aur Priya ek hi Wi-Fi par): Router Public IP 49.36.1.10
• Ghar 2 (Amit apne Wi-Fi par): Router Public IP 103.21.4.8
• Mobile Network (Neha 5G par): Carrier NAT Public IP 182.64.9.2
• Office Wi-Fi (Vikas): Office Router Public IP 27.55.12.9

1. Client Side ke OS Socket Tables (Har User ke Device mein)

Har user ke device ke OS ko sirf apna Private IP aur Server ka Public IP pata hota hai:

User	Device ke OS Socket Table mein Entry (Local Private IP:Port ↔ Server Public IP:Port)
Rahul (Laptop)	192.168.1.5 : 51001 ↔ 13.232.10.50 : 8080 (ESTABLISHED)
Priya (Phone - Same Wi-Fi)	192.168.1.8 : 51001 ↔ 13.232.10.50 : 8080 (ESTABLISHED)
Amit (Laptop)	192.168.0.12 : 49200 ↔ 13.232.10.50 : 8080 (ESTABLISHED)
Neha (Mobile 5G)	10.120.4.15 : 38100 ↔ 13.232.10.50 : 8080 (ESTABLISHED)
Vikas (Office PC)	172.16.5.20 : 60110 ↔ 13.232.10.50 : 8080 (ESTABLISHED)

1. Client Side ke OS Socket Tables (Har User ke Device mein)Export to Sheets
(Note: Dekho Rahul aur Priya dono ke device ne accidental same local port 51001 chuna, par unke Private IPs alag hain).

2. Beech Mein Router ki NAT Table (Ghar 1 ke Router par)

Jab Rahul aur Priya ka packet Ghar 1 ke Router (49.36.1.10) se bahar nikalta hai, toh Router unke Private IP ko hata kar apna Public IP aur naya Public Port lagata hai:

Ghar ka Private IP : Port	Internet ka Public IP : Port (NAT)	Server IP : Port
192.168.1.5 : 51001 (Rahul)	49.36.1.10 : 62001	13.232.10.50 : 8080
192.168.1.8 : 51001 (Priya)	49.36.1.10 : 62002	13.232.10.50 : 8080

2. Beech Mein Router ki NAT Table (Ghar 1 ke Router par)Export to Sheets
(Isi tarah Amit, Neha, aur Vikas ke routers/towers bhi apna-apna Public IP:Port lagate hain).

3. Server Side ka OS Socket Table (13.232.10.50 par)

Server ko kabhi bhi kisi user ka Private IP (192.168.x.x) dikhai nahi deta—Server ke Socket Table mein sirf Routers ke Public IP + NAT Ports hi save hote hain:

Socket ID (FD)	Local (Server IP : Port)	Remote (Router Public IP : NAT Port)	State	Asli User
FD 3	13.232.10.50 : 8080	* : *	LISTEN	Gatekeeper
FD 4	13.232.10.50 : 8080	49.36.1.10 : 62001	ESTABLISHED	Rahul
FD 5	13.232.10.50 : 8080	49.36.1.10 : 62002	ESTABLISHED	Priya
FD 6	13.232.10.50 : 8080	103.21.4.8 : 49200	ESTABLISHED	Amit
FD 7	13.232.10.50 : 8080	182.64.9.2 : 55120	ESTABLISHED	Neha
FD 8	13.232.10.50 : 8080	27.55.12.9 : 60110	ESTABLISHED	Vikas

3. Server Side ka OS Socket Table (13.232.10.50 par)Export to Sheets

Isse Kya Saaf Hua?

• Client Socket Table: Apna Private IP + Server ka Public IP rakhta hai.
• Router NAT Table: Private IP ko Public IP mein translate karta hai.
• Server Socket Table: Router ka Public IP + Apna Server IP rakhta hai—aur jab reply bhejta hai, toh isi Public IP:Port par bhejta hai, jise Router wapas Private IP mein badal kar sahi user ko de deta hai.
