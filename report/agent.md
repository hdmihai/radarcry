## Agent AI — eșuat

30 trecute · 6 atenționări · 1 eșecuri · 2 fără date sau în învățare (39 în total) — 2026-12-05T19:28:54.860Z

> Stare generală: eșuat — 30 de porți trecute, 6 atenționări, 1 eșecuri, 2 în învățare sau fără date (39 în total).
> Prioritatea 1 (serios): Cadența scanării complete — 12 rulări în 7 zile = 1.71/zi față de 6/zi promise de „17 */4 * * *” (29%); interval median 5.3 h, maxim 21.6 h. Remediu: GitHub rulează programările „best effort” și le sare la ore aglomerate; agentul completează cadența cu workflow_dispatch când nu rulează nimic, în limita zilnică din agent/config.json. Data trecută s-a rezolvat prin commitul 5c6a691 („Aplică fix: elimină bias venue din similaritate, adaugă R:R live și late entry …”).
> Alte probleme: Cadența pulsului (2.14/96 pe zi); Eficiența identificării: radarul indică proiectele corecte (TIMPURIU ×2.51); Actualizarea lunară a etichetelor on-chain (atenționare); Sonda săptămânală a surselor gratuite (39 zile); încă 2.
> Eficiență față de un desk profesional: paritate 87.7% permanent, 92.8% cu chei gratuite, 82.9% realizat în ultima rulare; prospețime livrată 75.4% (promisă 94.6%), fiabilitate 100% — eficiență efectivă 62.5% față de ținta de design 87.8%. Cea mai mare pârghie: programări sărite de GitHub (cadență sub cron) (15.9 puncte).
> Învățare: 272 de rulări ale agentului, 32 de norme învățate, 16 incidente deschise și 60 rezolvate, 12 remedieri reținute; 2306 prognoze în registrul de calibrare.
> Identificare (+20% în 72 h, 14735 de observații): banda TIMPURIU 8.9% față de 3.5% în univers (lift 2.51); verdictul de research timpuriu a prins 0.4% din 520 de mișcări.
> Auto-evaluare: 267 de rulări notate, Brier 0.010507 față de 0.016509 pentru regula naivă „ca data trecută”; skill 0.364 pe 147 de schimbări de stare.

<sub>șablon determinist — garda a respins textul modelului: cifre care nu apar în fapte: 25</sub>

### Cod — CI la fiecare push (Node 22 și 24)

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | CI verde pe ultimul commit din main | verde | CI pe 199205b „feat(faza-8a): persista istoricul de cercetare pentru Faza 8b” a trecut în 2 joburi (Node 22 și 24). |
| ✅ | Sintaxă validă în toate fișierele JS | 259/259 | 259 de verificări trecute în CI pe 199205b. |
| ✅ | Arhitectură hexagonală respectată | 7/7 | 7 verificări trecute în CI pe 199205b. |
| ✅ | Doar surse gratuite: hosturi aprobate, niciun abonament | 2/2 | 2 verificări trecute în CI pe 199205b. |
| ✅ | Exclusiv research: niciun endpoint de ordine sau retragere | 1/1 | 1 verificare trecută în CI pe 199205b. |
| ✅ | Testele de domeniu | 150/150 | 150 de verificări trecute în CI pe 199205b. |
| ✅ | Testele de aplicație și end-to-end | 74/74 | 74 de verificări trecute în CI pe 199205b. |
| ✅ | Testele de adaptoare și scripturi | 62/62 | 62 de verificări trecute în CI pe 199205b. |
| ✅ | Testele de interfață | 53/53 | 53 de verificări trecute în CI pe 199205b. |
| ✅ | Testele agentului AI | 104/104 | 104 verificări trecute în CI pe 199205b. |
| ✅ | Scanare DEMO offline, contract valid, site construit | trecut | Pasul „Offline DEMO scan, contract validation and site build” a trecut în 2 joburi. |
| ✅ | Pulsul păstrează contractul | trecut | Pasul „The pulse runs on top of the published snapshot without breaking the contract” a trecut în 2 joburi. |
| ✅ | Setul de etichete on-chain este prezent și clasifică | trecut | Pasul „The committed label dataset is present and classifies” a trecut în 2 joburi. |

### Rulare — fiecare scanare live

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Ultima scanare live a reușit | reușită | Scanarea din 2026-12-05 17:16 UTC (schedule) s-a încheiat în 24.4 min. |
| ✅ | Contractul publicat respectă schema | trecut | Pasul „Validate the published contract” a trecut. |
| ✅ | Sursele obligatorii au răspuns | 2/2 | CoinGecko (univers), Lumânări 1D/4H: OK. |
| ⚠️ | Furnizorii gratuiți răspund | 18/20 | Cu probleme: Solana JSON-RPC (RATE_LIMITED, 0% istoric); GitHub (PARTIAL, 74% istoric). |
| ✅ | Bugetele planurilor gratuite | max 30.8% | Cel mai solicitat plan: CoinGecko Demo, 30.8% din luna proiectată. |
| ✅ | Poarta de validitate aplicată | 406/0/124 | 406 verificate, 0 în verificare, 124 respinse; niciun proiect respins în liste. |
| ✅ | Prognoza ≥100×: listă de învățare și rată de bază | 20 de câștigători confirmați | 20 de câștigători confirmați din istoricul zilnic; bază ≥100× de la prețul zilei 0.1553% (anual 0.419%, accesibil ~135.3 zile/an); validare în afara eșantionului: ≥20×: 58.3% în top 20%. |
| ✅ | Durata scanării în normă | 10 min | 10 min din 22; norma învățată 10.105 min. |
| ✅ | Universul în normă | 530 eligibile | 4138 unificate, 530 eligibile, 530 cercetate în profunzime; în normă. |
| ✅ | Starea cercetării salvată | 190 de rulări | cri-state conține snapshot-ul ultimei scanări (2026-12-05T17:17:37.724Z); 190 de rulări de la 2026-10-24. |
| ✅ | Site-ul publică ultimul snapshot | sincron | https://hdmihai.github.io/radarcry/ servește rularea din 2026-12-05T17:17:37.724Z. |
| ✅ | Prospețimea datelor | 2.2 h | Snapshot vechi de 2.2 h. |
| ✅ | Nicio cheie în fișierele publicate | 3 fișiere | 3 fișiere publicate scanate (4272 KB): nicio cheie, niciun URL cu cheie. |

### Cadență și programare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ❌ | Cadența scanării complete | 1.71/6 pe zi | 12 rulări în 7 zile = 1.71/zi față de 6/zi promise de „17 */4 * * *” (29%); interval median 5.3 h, maxim 21.6 h. |
| ⚠️ | Cadența pulsului | 2.14/96 pe zi | 15 rulări în 7 zile = 2.14/zi față de 96/zi promise de „7,22,37,52 * * * *” (2%); interval median 3.5 h, maxim 15.5 h. |
| ✅ | Toate workflow-urile sunt active | 5/5 | Active: CI, Scan & deploy, Pulse, Probe surse, Actualizare etichete on-chain. |
| ✅ | Activitate în repository | 0.4 zile | Ultimul commit pe main: 2026-12-05 (acum 0.4 zile). |

### Verificări periodice

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ⚠️ | Sonda săptămânală a surselor gratuite | 39 zile | Ultima rulare acum 39 zile (așteptat: cel mult 8). |
| ⚠️ | Actualizarea lunară a etichetelor on-chain | — | Nicio rulare încheiată în 32 zile. |

### Model și învățare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| … | Calibrarea prognozei ≥100× / ≥20× | 2306 prognoze | 6 cohorte, 2306 prognoze; așteptate până acum 0.63 creșteri ≥20×, observate 2 — prea puține pentru un verdict. |
| … | Track record-ul semnalelor | 2 semnale | 2 semnale în cohorta „Stage 2 + Oportunitate > 80 + Risc < 60”, 1 deschise; nicio scadență nu are încă destule intrări pentru un verdict. |
| ⚠️ | Eficiența identificării: radarul indică proiectele corecte | TIMPURIU ×2.51 | 14735 de observații din 119 scanări (721 de proiecte), 520 de mișcări de +20% în 72 h; rata universului 3.5%. ID-1 trecut (×2.51) · ID-2 trecut (×1.98) · ID-3 trecut (ordonat) · ID-4 eșuat (×4.53) · ID-5 atenționare (0.4%). ID-4: Stage 3 (expansiune — târziu): 19.2% [13.7%–26.3%] din 104 observații (30 proiecte) au atins +30% în 7 zile, față de 4.2% în univers → lift 4.53; rezultat median la final -9.8%. Eticheta „târziu” ascunde proiecte care continuă să crească. ID-5: Candidat de research timpuriu (definiția de business): 10 observații, a semnalat 0.4% din 520 mișcări de +20% în 72 de ore (174 proiecte), prag 5%. |

### Agentul AI

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Memoria agentului | 272 de rulări | 272 de rulări ale agentului din 2026-10-31; 34/37 norme învățate; 17 incidente deschise, 60 rezolvate; 12 remedieri reținute. |
| ⚠️ | Narațiunea AI (model deschis local) | șablon | Șablon determinist: garda a respins textul modelului: cifre care nu apar în fapte: 25. |
| ✅ | Regulile fundamentale în memoria agentului | v1.0.0 · 21 reguli | Încărcate în memorie cu amprenta 7d5b11e8; în memorie din 2026-10-31: 16 trecute, 1 atenționare, 2 eșuate, 2 în învățare, 0 fără date. |
| ✅ | Auto-evaluarea capacității de învățare | skill 0.364 | Pe 267 de rulări (8904 predicții): Brier 0.010507, față de 0.016509 pentru „ca data trecută” și 0.018414 pentru frecvența simplă → skill 0.364 pe 147 de schimbări de stare; curba de învățare: Brier scade cu 0.008354 de la prima fereastră; normele: 88.9% din 4924 valori noi în banda p10–p90 (ținta 80%). |

### Eficiență față de un desk profesional

Paritate 87.7% permanent · 92.8% cu chei gratuite · 82.9% realizat; prospețime 75.4% (promisă 94.6%); fiabilitate 100% → **eficiență efectivă 62.5%** (design 87.8%).

### Acțiuni

- pornit: pulse.yml — ultimul puls a pornit acum 2.4 h; cron-ul promite unul la 15 min
