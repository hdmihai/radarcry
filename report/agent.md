## Agent AI — atenționare

31 trecute · 6 atenționări · 0 eșecuri · 2 fără date sau în învățare (39 în total) — 2026-12-12T11:43:32.502Z

> - Starea generală: 39 de porti, 31 în PAS, 6 în WARN, 0 în FAIL, 0 în UNKNOWN, 2 în LEARNING. Problema cea mai importantă: Sonda săptămânală a surselor gratuite, cu dovada că rulării sunt întârziți și remediul este să rulați-l manual din Actions.
> - Problema cea mai importantă: Sonda săptămânală a surselor gratuite, cu dovada că rulării sunt întârziți și remediul este să rulați-l manual din Actions.
> - Problemele restante: Cadenața scanării complete, eficiența identificării radarului, și furnizorii surse căzute.
> - Eficiența: Paritate 87.7%, Prospețime 81.2%, Eficiență efectivă 67.3%, Pârghie 11.1.
> - Radarul identifică 1.91 de mișcări față de univers, cu 12 de observații. Agentul a învățat 32 de rulări, 32 de norme invățate, 16 de incidente deschise și 60 de incidente rezolvate. Auto-evaluarea a notat 317 de rulări, cu Brier 0.01075 și schimbări 177.

<sub>scris de qwen2.5:3b (local), verificat cifră cu cifră</sub>

### Cod — CI la fiecare push (Node 22 și 24)

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | CI verde pe ultimul commit din main | verde | CI pe 9dec190 „feat(ui): split Prognoza 7 zile (runners) from Realizari 7 zile (movers) into separate tab” a trecut în 2 joburi (Node 22 și 24). |
| ✅ | Sintaxă validă în toate fișierele JS | 268/268 | 268 de verificări trecute în CI pe 9dec190. |
| ✅ | Arhitectură hexagonală respectată | 7/7 | 7 verificări trecute în CI pe 9dec190. |
| ✅ | Doar surse gratuite: hosturi aprobate, niciun abonament | 2/2 | 2 verificări trecute în CI pe 9dec190. |
| ✅ | Exclusiv research: niciun endpoint de ordine sau retragere | 1/1 | 1 verificare trecută în CI pe 9dec190. |
| ✅ | Testele de domeniu | 161/161 | 161 de verificări trecute în CI pe 9dec190. |
| ✅ | Testele de aplicație și end-to-end | 92/92 | 92 de verificări trecute în CI pe 9dec190. |
| ✅ | Testele de adaptoare și scripturi | 62/62 | 62 de verificări trecute în CI pe 9dec190. |
| ✅ | Testele de interfață | 53/53 | 53 de verificări trecute în CI pe 9dec190. |
| ✅ | Testele agentului AI | 104/104 | 104 verificări trecute în CI pe 9dec190. |
| ✅ | Scanare DEMO offline, contract valid, site construit | trecut | Pasul „Offline DEMO scan, contract validation and site build” a trecut în 2 joburi. |
| ✅ | Pulsul păstrează contractul | trecut | Pasul „The pulse runs on top of the published snapshot without breaking the contract” a trecut în 2 joburi. |
| ✅ | Setul de etichete on-chain este prezent și clasifică | trecut | Pasul „The committed label dataset is present and classifies” a trecut în 2 joburi. |

### Rulare — fiecare scanare live

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Ultima scanare live a reușit | reușită | Scanarea din 2026-12-12 11:20 UTC (push) s-a încheiat în 23.1 min. |
| ✅ | Contractul publicat respectă schema | trecut | Pasul „Validate the published contract” a trecut. |
| ✅ | Sursele obligatorii au răspuns | 2/2 | CoinGecko (univers), Lumânări 1D/4H: OK. |
| ⚠️ | Furnizorii gratuiți răspund | 18/20 | Cu probleme: Solana JSON-RPC (RATE_LIMITED, 0% istoric); GitHub (PARTIAL, 74% istoric). |
| ✅ | Bugetele planurilor gratuite | max 37.8% | Cel mai solicitat plan: CoinGecko Demo, 37.8% din luna proiectată. |
| ✅ | Poarta de validitate aplicată | 383/0/101 | 383 verificate, 0 în verificare, 101 respinse; niciun proiect respins în liste. |
| ✅ | Prognoza ≥100×: listă de învățare și rată de bază | 21 de câștigători confirmați | 21 de câștigători confirmați din istoricul zilnic; bază ≥100× de la prețul zilei 0.1568% (anual 0.423%, accesibil ~135.3 zile/an); validare în afara eșantionului: ≥20×: 61.5% în top 20%. |
| ✅ | Durata scanării în normă | 9.9 min | 9.9 min din 22; norma învățată 9.97 min. |
| ✅ | Universul în normă | 484 eligibile | 3784 unificate, 484 eligibile, 484 cercetate în profunzime; în normă. |
| ✅ | Starea cercetării salvată | 220 de rulări | cri-state conține snapshot-ul ultimei scanări (2026-12-12T11:21:30.764Z); 220 de rulări de la 2026-10-24. |
| ✅ | Site-ul publică ultimul snapshot | sincron | https://hdmihai.github.io/radarcry/ servește rularea din 2026-12-12T11:21:30.764Z. |
| ✅ | Prospețimea datelor | 0.4 h | Snapshot vechi de 0.4 h. |
| ✅ | Nicio cheie în fișierele publicate | 3 fișiere | 3 fișiere publicate scanate (4378 KB): nicio cheie, niciun URL cu cheie. |

### Cadență și programare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ⚠️ | Cadența scanării complete | 2.71/6 pe zi | 19 rulări în 7 zile = 2.71/zi față de 6/zi promise de „17 */4 * * *” (45%); interval median 4.6 h, maxim 15.6 h. |
| ⚠️ | Cadența pulsului | 2.57/96 pe zi | 18 rulări în 7 zile = 2.57/zi față de 96/zi promise de „7,22,37,52 * * * *” (3%); interval median 4.7 h, maxim 13.6 h. |
| ✅ | Toate workflow-urile sunt active | 5/5 | Active: CI, Scan & deploy, Pulse, Probe surse, Actualizare etichete on-chain. |
| ✅ | Activitate în repository | 0 zile | Ultimul commit pe main: 2026-12-12 (acum 0 zile). |

### Verificări periodice

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ⚠️ | Sonda săptămânală a surselor gratuite | 45.7 zile | Ultima rulare acum 45.7 zile (așteptat: cel mult 8). |
| ⚠️ | Actualizarea lunară a etichetelor on-chain | — | Nicio rulare încheiată în 32 zile. |

### Model și învățare

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| … | Calibrarea prognozei ≥100× / ≥20× | 2698 de prognoze | 7 cohorte, 2698 de prognoze; așteptate până acum 0.82 creșteri ≥20×, observate 2 — prea puține pentru un verdict. |
| … | Track record-ul semnalelor | 3 semnale | 3 semnale în cohorta „Stage 2 + Oportunitate > 80 + Risc < 60”, 2 deschise; nicio scadență nu are încă destule intrări pentru un verdict. |
| ⚠️ | Eficiența identificării: radarul indică proiectele corecte | TIMPURIU ×1.91 | 14898 de observații din 118 scanări (707 proiecte), 654 de mișcări de +20% în 72 h; rata universului 4.4%. ID-1 trecut (×1.91) · ID-2 trecut (×1.76) · ID-3 trecut (ordonat) · ID-4 eșuat (×3.02) · ID-5 atenționare (0.2%). ID-4: Stage 3 (expansiune — târziu): 14.7% [9.7%–21.7%] din 95 observații (26 proiecte) au atins +30% în 7 zile, față de 4.9% în univers → lift 3.02; rezultat median la final -18.4%. Eticheta „târziu” ascunde proiecte care continuă să crească. ID-5: Candidat de research timpuriu (definiția de business): 12 observații, a semnalat 0.2% din 654 mișcări de +20% în 72 de ore (221 proiecte), prag 5%. |

### Agentul AI

| | Poartă | Valoare | Dovadă |
|---|---|---|---|
| ✅ | Memoria agentului | 322 de rulări | 322 de rulări ale agentului din 2026-10-31; 34/37 norme învățate; 17 incidente deschise, 60 rezolvate; 16 remedieri reținute. |
| ✅ | Narațiunea AI (model deschis local) | qwen2.5:3b | Rezumat scris de qwen2.5:3b, verificat: fiecare cifră se regăsește în fapte. |
| ✅ | Regulile fundamentale în memoria agentului | v1.0.0 · 21 reguli | Încărcate în memorie cu amprenta 7d5b11e8; în memorie din 2026-10-31: 16 trecute, 2 atenționări, 1 eșuată, 2 în învățare, 0 fără date. |
| ✅ | Auto-evaluarea capacității de învățare | skill 0.356 | Pe 317 rulări (10604 predicții): Brier 0.01075, față de 0.016692 pentru „ca data trecută” și 0.019649 pentru frecvența simplă → skill 0.356 pe 177 de schimbări de stare; curba de învățare: Brier scade cu 0.004565 de la prima fereastră; normele: 89.4% din 5865 valori noi în banda p10–p90 (ținta 80%). |

### Eficiență față de un desk profesional

Paritate 87.7% permanent · 92.8% cu chei gratuite · 82.9% realizat; prospețime 81.2% (promisă 94.6%); fiabilitate 100% → **eficiență efectivă 67.3%** (design 87.8%).

### Acțiuni

- pornit: pulse.yml — ultimul puls a pornit acum 9.1 h; cron-ul promite unul la 15 min
