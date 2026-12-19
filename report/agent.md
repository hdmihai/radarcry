## Agent AI — eșuat

31 trecute · 5 atenționări · 1 eșecuri · 2 fără date sau în învățare (39 în total) — 2026-12-19T14:39:29.748Z

> - Starea generală: 39 de porti, 3 FAIL, 5 WARN, 1 LEARNING, 2 UNKNOWN.
> - Problema cea mai importantă: Cadența scanării complete, cu dovada că 16 rulări în 7 zile nu respectă cadența de 6 scanări pe zi, și remediul este să folosească workflow_dispatch pentru a completea cadența.
> - Alte probleme: Cadența pulsului, eficiența identificării radarului, și furnizorii surse căzute.
> - Eficiența: Paritate 87.7%, prospețime 80.4%, eficiență efectivă 66.7%, pârghie 100%.
> - Radarul identifică 20% din mișcările, cu 12 observații care prind verdictul, iar agentul a învățat 32 de norme, 16 de incidente deschise, și 14 de remedieri.

<sub>scris de qwen2.5:3b (local), verificat cifră cu cifră</sub>

### Cod — CI la fiecare push (Node 22 și 24)

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | CI verde pe ultimul commit din main | verde | CI pe c94f4b1 „feat(social): news RSS adapter + VADER sentiment research (session 1)” a trecut în 2 joburi (Node 22 și 24). |
| ✅ | Sintaxă validă în toate fișierele JS | 279/279 | 279 de verificări trecute în CI pe c94f4b1. |
| ✅ | Arhitectură hexagonală respectată | 7/7 | 7 verificări trecute în CI pe c94f4b1. |
| ✅ | Doar surse gratuite: hosturi aprobate, niciun abonament | 2/2 | 2 verificări trecute în CI pe c94f4b1. |
| ✅ | Exclusiv research: niciun endpoint de ordine sau retragere | 1/1 | 1 verificare trecută în CI pe c94f4b1. |
| ✅ | Testele de domeniu | 189/189 | 189 de verificări trecute în CI pe c94f4b1. |
| ✅ | Testele de aplicație și end-to-end | 92/92 | 92 de verificări trecute în CI pe c94f4b1. |
| ✅ | Testele de adaptoare și scripturi | 69/69 | 69 de verificări trecute în CI pe c94f4b1. |
| ✅ | Testele de interfață | 71/71 | 71 de verificări trecute în CI pe c94f4b1. |
| ✅ | Testele agentului AI | 104/104 | 104 verificări trecute în CI pe c94f4b1. |
| ✅ | Scanare DEMO offline, contract valid, site construit | trecut | Pasul „Offline DEMO scan, contract validation and site build” a trecut în 2 joburi. |
| ✅ | Pulsul păstrează contractul | trecut | Pasul „The pulse runs on top of the published snapshot without breaking the contract” a trecut în 2 joburi. |
| ✅ | Setul de etichete on-chain este prezent și clasifică | trecut | Pasul „The committed label dataset is present and classifies” a trecut în 2 joburi. |

### Rulare — fiecare scanare live

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Ultima scanare live a reușit | reușită | Scanarea din 2026-12-19 14:16 UTC (schedule) s-a încheiat în 22.2 min. |
| ✅ | Contractul publicat respectă schema | trecut | Pasul „Validate the published contract” a trecut. |
| ✅ | Sursele obligatorii au răspuns | 2/2 | CoinGecko (univers), Lumânări 1D/4H: OK. |
| ⚠️ | Furnizorii gratuiți răspund | 18/20 | Cu probleme: Solana JSON-RPC (RATE_LIMITED, 0% istoric); GitHub (PARTIAL, 74% istoric). |
| ✅ | Bugetele planurilor gratuite | max 37.8% | Cel mai solicitat plan: CoinGecko Demo, 37.8% din luna proiectată. |
| ✅ | Poarta de validitate aplicată | 368/0/109 | 368 verificate, 0 în verificare, 109 respinse; niciun proiect respins în liste. |
| ✅ | Prognoza ≥100×: listă de învățare și rată de bază | 20 de câștigători confirmați | 20 de câștigători confirmați din istoricul zilnic; bază ≥100× de la prețul zilei 0.1612% (anual 0.435%, accesibil ~135.3 zile/an); validare în afara eșantionului: ≥20×: 83.3% în top 20%. |
| ✅ | Durata scanării în normă | 9.8 min | 9.8 min din 22; norma învățată 9.9 min. |
| ✅ | Universul în normă | 477 eligibile | 3808 unificate, 477 eligibile, 477 cercetate în profunzime; în normă. |
| ✅ | Starea cercetării salvată | 251 de rulări | cri-state conține snapshot-ul ultimei scanări (2026-12-19T14:18:04.360Z); 251 de rulări de la 2026-10-24. |
| ✅ | Site-ul publică ultimul snapshot | sincron | https://hdmihai.github.io/radarcry/ servește rularea din 2026-12-19T14:18:04.360Z. |
| ✅ | Prospețimea datelor | 0.4 h | Snapshot vechi de 0.4 h. |
| ✅ | Nicio cheie în fișierele publicate | 3 fișiere | 3 fișiere publicate scanate (4376 KB): nicio cheie, niciun URL cu cheie. |

### Cadență și programare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ❌ | Cadența scanării complete | 2.29/6 pe zi | 16 rulări în 7 zile = 2.29/zi față de 6/zi promise de „17 */4 * * *” (38%); interval median 3.5 h, maxim 9.1 h. |
| ⚠️ | Cadența pulsului | 3.29/96 pe zi | 23 de rulări în 7 zile = 3.29/zi față de 96/zi promise de „7,22,37,52 * * * *” (3%); interval median 3 h, maxim 6.6 h. |
| ✅ | Toate workflow-urile sunt active | 5/5 | Active: CI, Scan & deploy, Pulse, Probe surse, Actualizare etichete on-chain. |
| ✅ | Activitate în repository | 0.1 zile | Ultimul commit pe main: 2026-12-19 (acum 0.1 zile). |

### Verificări periodice

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ⚠️ | Sonda săptămânală a surselor gratuite | 52.8 zile | Ultima rulare acum 52.8 zile (așteptat: cel mult 8). |
| ⚠️ | Actualizarea lunară a etichetelor on-chain | — | Nicio rulare încheiată în 32 zile. |

### Model și învățare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| … | Calibrarea prognozei ≥100× / ≥20× | 3067 de prognoze | 8 cohorte, 3067 de prognoze; așteptate până acum 1.03 creșteri ≥20×, observate 2 — prea puține pentru un verdict. |
| … | Track record-ul semnalelor | 3 semnale | 3 semnale în cohorta „Stage 2 + Oportunitate > 80 + Risc < 60”, 1 deschise; nicio scadență nu are încă destule intrări pentru un verdict. |
| ⚠️ | Eficiența identificării: radarul indică proiectele corecte | TIMPURIU ×2.23 | 14607 observații din 111 scanări (690 de proiecte), 706 mișcări de +20% în 72 h; rata universului 4.8%. ID-1 trecut (×2.23) · ID-2 trecut (×1.58) · ID-3 trecut (ordonat) · ID-4 eșuat (×2.46) · ID-5 atenționare (0%). ID-4: Stage 3 (expansiune — târziu): 13.7% [9.5%–19.4%] din 131 observații (39 proiecte) au atins +30% în 7 zile, față de 5.6% în univers → lift 2.46; rezultat median la final -17.5%. Eticheta „târziu” ascunde proiecte care continuă să crească. ID-5: Candidat de research timpuriu (definiția de business): 12 observații, a semnalat 0% din 706 mișcări de +20% în 72 de ore (234 proiecte), prag 5%. |

### Agentul AI

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Memoria agentului | 376 de rulări | 376 de rulări ale agentului din 2026-10-31; 36/37 norme învățate; 16 incidente deschise, 60 rezolvate; 14 remedieri reținute. |
| ✅ | Narațiunea AI (model deschis local) | qwen2.5:3b | Rezumat scris de qwen2.5:3b, verificat: fiecare cifră se regăsește în fapte. |
| ✅ | Regulile fundamentale în memoria agentului | v1.0.0 · 21 reguli | Încărcate în memorie cu amprenta 7d5b11e8; în memorie din 2026-10-31: 16 trecute, 1 atenționare, 2 eșuate, 2 în învățare, 0 fără date. |
| ✅ | Auto-evaluarea capacității de învățare | skill 0.366 | Pe 371 de rulări (12440 de predicții): Brier 0.010863, față de 0.017122 pentru „ca data trecută” și 0.01952 pentru frecvența simplă → skill 0.366 pe 213 schimbări de stare; curba de învățare: Brier scade cu 0.00623 de la prima fereastră; normele: 89.9% din 6863 valori noi în banda p10–p90 (ținta 80%). |

### Eficiență față de un desk profesional

Paritate 87.7% permanent · 92.8% cu chei gratuite · 80.8% realizat; prospețime 80.3% (promisă 94.6%); fiabilitate 100% → **eficiență efectivă 64.9%** (design 87.8%).
