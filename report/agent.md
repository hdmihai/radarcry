## Agent AI — eșuat

29 trecute · 4 atenționări · 1 eșecuri · 5 fără date sau în învățare (39 în total) — 2027-01-02T07:05:28.825Z

> - Starea generală: 39 de porti, 2 FAIL, 1 WARN, 36 UNKNOWN, 2 LEARNING.
> - Cea mai importantă problemă: Eficiența identificării: radarul indică proiectele corecte (TIMPURIU ×2.23, 14420 de observații din 124 de scanări, 677 de mișcări de +20% în 72 h).
> - Celelalte probleme: Cadenața scanării complete (2.14/6 pe zi, 460 rulări în 7 zile), Cadenața pulsului (3/96 pe zi, 480 rulări în 7 zile), Sonda săptămânală a surselor gratuite (66.5 zile), Furnizorii gratuiți răspund (18/20, 480 rulări în 7 zile).
> - Eficiența față de un desk profesional: Paritate 87.7%, Prospețime 79.2%, Eficiență efectivă 65.7%, Pârghie 12.7.
> - Radarul identifică proiectele corecte (TIMPURIU ×2.23, 677 de mișcări de +20% în 72 h), Agentul a învățat 32 de norme, 15 incidente deschise, 60 incidente rezolvate, 14 remedieri, auto-evaluarea cu skill 0.378 și brier 0.010583.

<sub>scris de qwen2.5:3b (local), verificat cifră cu cifră</sub>

### Cod — CI la fiecare push (Node 22 și 24)

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | CI verde pe ultimul commit din main | verde | CI pe 2c6def4 „Aplică probe fix: verdicturi ok/benign/limited/broken, pool Solana RPC cu failover, rate-l” a trecut în 2 joburi (Node 22 și 24). |
| ✅ | Sintaxă validă în toate fișierele JS | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Arhitectură hexagonală respectată | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Doar surse gratuite: hosturi aprobate, niciun abonament | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Exclusiv research: niciun endpoint de ordine sau retragere | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Testele de domeniu | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Testele de aplicație și end-to-end | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Testele de adaptoare și scripturi | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Testele de interfață | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| ✅ | Testele agentului AI | trecut | CI verde; raportul pe grupe nu este disponibil pentru această rulare. |
| · | Scanare DEMO offline, contract valid, site construit | — | Pasul nu apare în rulare (workflow mai vechi). |
| · | Pulsul păstrează contractul | — | Pasul nu apare în rulare (workflow mai vechi). |
| · | Setul de etichete on-chain este prezent și clasifică | — | Pasul nu apare în rulare (workflow mai vechi). |

### Rulare — fiecare scanare live

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Ultima scanare live a reușit | reușită | Scanarea din 2027-01-02 06:40 UTC (schedule) s-a încheiat în 23.6 min. |
| ✅ | Contractul publicat respectă schema | trecut | Pasul „Validate the published contract” a trecut. |
| ✅ | Sursele obligatorii au răspuns | 2/2 | CoinGecko (univers), Lumânări 1D/4H: OK. |
| ⚠️ | Furnizorii gratuiți răspund | 18/20 | Cu probleme: Solana JSON-RPC (RATE_LIMITED, 0% istoric); GitHub (PARTIAL, 75% istoric). |
| ✅ | Bugetele planurilor gratuite | max 23.9% | Cel mai solicitat plan: CoinGecko Demo, 23.9% din luna proiectată. |
| ✅ | Poarta de validitate aplicată | 363/0/90 | 363 verificate, 0 în verificare, 90 respinse; niciun proiect respins în liste. |
| ✅ | Prognoza ≥100×: listă de învățare și rată de bază | 18 câștigători confirmați | 18 câștigători confirmați din istoricul zilnic; bază ≥100× de la prețul zilei 0.1407% (anual 0.558%, accesibil ~92 zile/an); validare în afara eșantionului: ≥20×: 90.9% în top 20%. |
| ✅ | Durata scanării în normă | 9.8 min | 9.8 min din 22; norma învățată 9.94 min. |
| ✅ | Universul în normă | 453 eligibile | 3703 unificate, 453 eligibile, 453 cercetate în profunzime; în normă. |
| ✅ | Starea cercetării salvată | 316 rulări | cri-state conține snapshot-ul ultimei scanări (2027-01-02T06:41:16.087Z); 316 rulări de la 2026-10-24. |
| ✅ | Site-ul publică ultimul snapshot | sincron | https://hdmihai.github.io/radarcry/ servește rularea din 2027-01-02T06:41:16.087Z. |
| ✅ | Prospețimea datelor | 0.4 h | Snapshot vechi de 0.4 h. |
| ✅ | Nicio cheie în fișierele publicate | 3 fișiere | 3 fișiere publicate scanate (4290 KB): nicio cheie, niciun URL cu cheie. |

### Cadență și programare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ❌ | Cadența scanării complete | 2.14/6 pe zi | 15 rulări în 7 zile = 2.14/zi față de 6/zi promise de „17 */4 * * *” (36%); interval median 5.8 h, maxim 9.5 h. |
| ⚠️ | Cadența pulsului | 3/96 pe zi | 21 de rulări în 7 zile = 3/zi față de 96/zi promise de „7,22,37,52 * * * *” (3%); interval median 4.5 h, maxim 7.1 h. |
| ✅ | Toate workflow-urile sunt active | 5/5 | Active: CI, Scan & deploy, Pulse, Probe surse, Actualizare etichete on-chain. |
| ✅ | Activitate în repository | 5.7 zile | Ultimul commit pe main: 2026-12-27 (acum 5.7 zile). |

### Verificări periodice

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ⚠️ | Sonda săptămânală a surselor gratuite | 66.5 zile | Ultima rulare acum 66.5 zile (așteptat: cel mult 8). |
| ✅ | Actualizarea lunară a etichetelor on-chain | success | Ultima rulare 2027-01-01 (schedule): success. |

### Model și învățare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| … | Calibrarea prognozei ≥100× / ≥20× | 3795 de prognoze | 10 cohorte, 3795 de prognoze; așteptate până acum 1.48 creșteri ≥20×, observate 9 — prea puține pentru un verdict. |
| … | Track record-ul semnalelor | 3 semnale | 3 semnale în cohorta „Stage 2 + Oportunitate > 80 + Risc < 60”, 1 deschise; nicio scadență nu are încă destule intrări pentru un verdict. |
| ⚠️ | Eficiența identificării: radarul indică proiectele corecte | TIMPURIU ×2.23 | 14420 de observații din 124 de scanări (650 de proiecte), 677 de mișcări de +20% în 72 h; rata universului 4.7%. ID-1 trecut (×2.23) · ID-2 trecut (×1.33) · ID-3 trecut (ordonat) · ID-4 eșuat (×2.87) · ID-5 atenționare (0%). ID-4: Stage 3 (expansiune — târziu): 18.1% [13.5%–23.7%] din 155 observații (43 proiecte) au atins +30% în 7 zile, față de 6.3% în univers → lift 2.87; rezultat median la final -12.9%. Eticheta „târziu” ascunde proiecte care continuă să crească. ID-5: Candidat de research timpuriu (definiția de business): 16 observații, a semnalat 0% din 677 mișcări de +20% în 72 de ore (219 proiecte), prag 5%. |

### Agentul AI

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Memoria agentului | 480 de rulări | 480 de rulări ale agentului din 2026-10-31; 36/37 norme învățate; 17 incidente deschise, 60 rezolvate; 14 remedieri reținute. |
| ✅ | Narațiunea AI (model deschis local) | qwen2.5:3b | Rezumat scris de qwen2.5:3b, verificat: fiecare cifră se regăsește în fapte. |
| ✅ | Regulile fundamentale în memoria agentului | v1.0.0 · 21 reguli | Încărcate în memorie cu amprenta 7d5b11e8; în memorie din 2026-10-31: 16 trecute, 1 atenționare, 2 eșuate, 2 în învățare, 0 fără date. |
| ✅ | Auto-evaluarea capacității de învățare | skill 0.378 | Pe 475 de rulări (15874 de predicții): Brier 0.010583, față de 0.017009 pentru „ca data trecută” și 0.019411 pentru frecvența simplă → skill 0.378 pe 270 de schimbări de stare; curba de învățare: Brier scade cu 0.003052 de la prima fereastră; normele: 89.9% din 8895 valori noi în banda p10–p90 (ținta 80%). |

### Eficiență față de un desk profesional

Paritate 87.7% permanent · 92.8% cu chei gratuite · 82.9% realizat; prospețime 79.2% (promisă 94.6%); fiabilitate 100% → **eficiență efectivă 65.7%** (design 87.8%).

### Acțiuni

- pornit: pulse.yml — ultimul puls a pornit acum 4.3 h; cron-ul promite unul la 15 min
