## Agent AI — eșuat

30 trecute · 6 atenționări · 1 eșecuri · 2 fără date sau în învățare (39 în total) — 2026-12-26T14:48:20.768Z

> Stare generală: eșuat — 30 de porți trecute, 6 atenționări, 1 eșecuri, 2 în învățare sau fără date (39 în total).
> Prioritatea 1 (serios): Cadența scanării complete — 15 rulări în 7 zile = 2.14/zi față de 6/zi promise de „17 */4 * * *” (36%); interval median 5.4 h, maxim 10.8 h. Remediu: GitHub rulează programările „best effort” și le sare la ore aglomerate; agentul completează cadența cu workflow_dispatch când nu rulează nimic, în limita zilnică din agent/config.json. Data trecută s-a rezolvat prin commitul 5c6a691 („Aplică fix: elimină bias venue din similaritate, adaugă R:R live și late entry …”).
> Alte probleme: Cadența pulsului (3.71/96 pe zi); Eficiența identificării: radarul indică proiectele corecte (TIMPURIU ×2.02); Actualizarea lunară a etichetelor on-chain (atenționare); Sonda săptămânală a surselor gratuite (59.8 zile); încă 2.
> Eficiență față de un desk profesional: paritate 87.7% permanent, 92.8% cu chei gratuite, 82.9% realizat în ultima rulare; prospețime livrată 80% (promisă 94.6%), fiabilitate 100% — eficiență efectivă 66.3% față de ținta de design 87.8%. Cea mai mare pârghie: programări sărite de GitHub (cadență sub cron) (12.1 puncte).
> Învățare: 431 de rulări ale agentului, 32 de norme învățate, 16 incidente deschise și 60 rezolvate, 13 remedieri reținute; 3431 de prognoze în registrul de calibrare.
> Identificare (+20% în 72 h, 14556 de observații): banda TIMPURIU 9.6% față de 4.8% în univers (lift 2.02); verdictul de research timpuriu a prins 0% din 692 de mișcări.
> Auto-evaluare: 426 de rulări notate, Brier 0.010666 față de 0.017175 pentru regula naivă „ca data trecută”; skill 0.379 pe 245 de schimbări de stare.

<sub>șablon determinist — garda a respins textul modelului: cifre care nu apar în fapte: 3400, 670, 608, 2850</sub>

### Cod — CI la fiecare push (Node 22 și 24)

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | CI verde pe ultimul commit din main | verde | CI pe d6a06f1 „feat(fundamentals): run-scan computes snapshot.fundamentals (3c)” a trecut în 2 joburi (Node 22 și 24). |
| ✅ | Sintaxă validă în toate fișierele JS | 283/283 | 283 de verificări trecute în CI pe d6a06f1. |
| ✅ | Arhitectură hexagonală respectată | 7/7 | 7 verificări trecute în CI pe d6a06f1. |
| ✅ | Doar surse gratuite: hosturi aprobate, niciun abonament | 2/2 | 2 verificări trecute în CI pe d6a06f1. |
| ✅ | Exclusiv research: niciun endpoint de ordine sau retragere | 1/1 | 1 verificare trecută în CI pe d6a06f1. |
| ✅ | Testele de domeniu | 201/201 | 201 verificări trecute în CI pe d6a06f1. |
| ✅ | Testele de aplicație și end-to-end | 95/95 | 95 de verificări trecute în CI pe d6a06f1. |
| ✅ | Testele de adaptoare și scripturi | 74/74 | 74 de verificări trecute în CI pe d6a06f1. |
| ✅ | Testele de interfață | 71/71 | 71 de verificări trecute în CI pe d6a06f1. |
| ✅ | Testele agentului AI | 104/104 | 104 verificări trecute în CI pe d6a06f1. |
| ✅ | Scanare DEMO offline, contract valid, site construit | trecut | Pasul „Offline DEMO scan, contract validation and site build” a trecut în 2 joburi. |
| ✅ | Pulsul păstrează contractul | trecut | Pasul „The pulse runs on top of the published snapshot without breaking the contract” a trecut în 2 joburi. |
| ✅ | Setul de etichete on-chain este prezent și clasifică | trecut | Pasul „The committed label dataset is present and classifies” a trecut în 2 joburi. |

### Rulare — fiecare scanare live

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Ultima scanare live a reușit | reușită | Scanarea din 2026-12-26 14:25 UTC (push) s-a încheiat în 22.6 min. |
| ✅ | Contractul publicat respectă schema | trecut | Pasul „Validate the published contract” a trecut. |
| ✅ | Sursele obligatorii au răspuns | 2/2 | CoinGecko (univers), Lumânări 1D/4H: OK. |
| ⚠️ | Furnizorii gratuiți răspund | 18/20 | Cu probleme: Solana JSON-RPC (RATE_LIMITED, 0% istoric); GitHub (PARTIAL, 74% istoric). |
| ✅ | Bugetele planurilor gratuite | max 40.4% | Cel mai solicitat plan: CoinGecko Demo, 40.4% din luna proiectată. |
| ✅ | Poarta de validitate aplicată | 360/0/95 | 360 verificate, 0 în verificare, 95 respinse; niciun proiect respins în liste. |
| ✅ | Prognoza ≥100×: listă de învățare și rată de bază | 20 de câștigători confirmați | 20 de câștigători confirmați din istoricul zilnic; bază ≥100× de la prețul zilei 0.156% (anual 0.554%, accesibil ~102.8 zile/an); validare în afara eșantionului: ≥20×: 91.7% în top 20%. |
| ✅ | Durata scanării în normă | 9.8 min | 9.8 min din 22; norma învățată 9.905 min. |
| ✅ | Universul în normă | 455 eligibile | 3679 unificate, 455 eligibile, 455 cercetate în profunzime; în normă. |
| ✅ | Starea cercetării salvată | 286 de rulări | cri-state conține snapshot-ul ultimei scanări (2026-12-26T14:26:28.028Z); 286 de rulări de la 2026-10-24. |
| ✅ | Site-ul publică ultimul snapshot | sincron | https://hdmihai.github.io/radarcry/ servește rularea din 2026-12-26T14:26:28.028Z. |
| ✅ | Prospețimea datelor | 0.4 h | Snapshot vechi de 0.4 h. |
| ✅ | Nicio cheie în fișierele publicate | 3 fișiere | 3 fișiere publicate scanate (4428 KB): nicio cheie, niciun URL cu cheie. |

### Cadență și programare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ❌ | Cadența scanării complete | 2.14/6 pe zi | 15 rulări în 7 zile = 2.14/zi față de 6/zi promise de „17 */4 * * *” (36%); interval median 5.4 h, maxim 10.8 h. |
| ⚠️ | Cadența pulsului | 3.71/96 pe zi | 26 de rulări în 7 zile = 3.71/zi față de 96/zi promise de „7,22,37,52 * * * *” (4%); interval median 2.7 h, maxim 4.4 h. |
| ✅ | Toate workflow-urile sunt active | 5/5 | Active: CI, Scan & deploy, Pulse, Probe surse, Actualizare etichete on-chain. |
| ✅ | Activitate în repository | 0 zile | Ultimul commit pe main: 2026-12-26 (acum 0 zile). |

### Verificări periodice

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ⚠️ | Sonda săptămânală a surselor gratuite | 59.8 zile | Ultima rulare acum 59.8 zile (așteptat: cel mult 8). |
| ⚠️ | Actualizarea lunară a etichetelor on-chain | — | Nicio rulare încheiată în 32 zile. |

### Model și învățare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| … | Calibrarea prognozei ≥100× / ≥20× | 3431 de prognoze | 9 cohorte, 3431 de prognoze; așteptate până acum 1.25 creșteri ≥20×, observate 2 — prea puține pentru un verdict. |
| … | Track record-ul semnalelor | 3 semnale | 3 semnale în cohorta „Stage 2 + Oportunitate > 80 + Risc < 60”, 1 deschise; nicio scadență nu are încă destule intrări pentru un verdict. |
| ⚠️ | Eficiența identificării: radarul indică proiectele corecte | TIMPURIU ×2.02 | 14556 de observații din 118 scanări (662 de proiecte), 692 de mișcări de +20% în 72 h; rata universului 4.8%. ID-1 trecut (×2.02) · ID-2 trecut (×1.52) · ID-3 trecut (ordonat) · ID-4 eșuat (×2.34) · ID-5 atenționare (0%). ID-4: Stage 3 (expansiune — târziu): 14.3% [10%–20%] din 133 observații (40 proiecte) au atins +30% în 7 zile, față de 6.1% în univers → lift 2.34; rezultat median la final -18%. Eticheta „târziu” ascunde proiecte care continuă să crească. ID-5: Candidat de research timpuriu (definiția de business): 17 observații, a semnalat 0% din 692 mișcări de +20% în 72 de ore (219 proiecte), prag 5%. |

### Agentul AI

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Memoria agentului | 431 de rulări | 431 de rulări ale agentului din 2026-10-31; 36/37 norme învățate; 17 incidente deschise, 60 rezolvate; 13 remedieri reținute. |
| ⚠️ | Narațiunea AI (model deschis local) | șablon | Șablon determinist: garda a respins textul modelului: cifre care nu apar în fapte: 3400, 670, 608, 2850. |
| ✅ | Regulile fundamentale în memoria agentului | v1.0.0 · 21 reguli | Încărcate în memorie cu amprenta 7d5b11e8; în memorie din 2026-10-31: 16 trecute, 1 atenționare, 2 eșuate, 2 în învățare, 0 fără date. |
| ✅ | Auto-evaluarea capacității de învățare | skill 0.379 | Pe 426 de rulări (14265 de predicții): Brier 0.010666, față de 0.017175 pentru „ca data trecută” și 0.019339 pentru frecvența simplă → skill 0.379 pe 245 de schimbări de stare; curba de învățare: Brier scade cu 0.007897 de la prima fereastră; normele: 90.1% din 7955 valori noi în banda p10–p90 (ținta 80%). |

### Eficiență față de un desk profesional

Paritate 87.7% permanent · 92.8% cu chei gratuite · 82.9% realizat; prospețime 80% (promisă 94.6%); fiabilitate 100% → **eficiență efectivă 66.3%** (design 87.8%).
