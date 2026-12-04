# Funktionsverkstan

En utmaningsapp i matematik för åk 7–9, för elever som vill mer än vanliga uppgifter: linjära funktioner
y = kx + m, lutning och skärning, grafer i vardagen, att anpassa en linje till mätningar, linjär mot
exponentiell tillväxt och ett smakprov på andragradsfunktioner. Byggd på Skolappars startmall med stationer
(`core.js` är motorn, innehållet ligger i `app.js`). Ren HTML, CSS och JavaScript, inget byggsteg.

## Stationer
Varje station börjar med en levande graf att utforska (reglage eller handtag att dra) och en fråga att
förutsäga, och sedan sex uppgifter som klättrar från Nivå 1 (åk 7) till **Kluring** (gymnasiet).
Ledtrådar i tre steg (knuff, metod, ett steg), förklaring efter varje svar, felsvar kommer tillbaka som
repetition, två missar ger en lättare uppgift, en extra stjärna utan ledtrådar, och stationen är klar
efter fyra rätt i rad. Uppgifter märkta *Utmaning* går att lösa på flera sätt.

1. **Räta linjen** – k och m ur graf och två punkter, nollställe, skärningspunkt, vinkelräta linjer.
2. **Grafer i vardagen** – sträcka–tid och fart, vad k och m betyder, när två abonnemang kostar lika, medelfart.
3. **Linjen i datan** – dra en linje genom mätningar, medelavvikelse, prognoser och när modellen slutar gälla.
4. **Linjärt eller exponentiellt** – förändringsfaktor, ränta på ränta, fördubblingstid, när B går om A.
5. **Parabeln** – symmetrilinje, vändpunkt, nollställen, kastbana och största area.
6. **Blandad utmaning** – åtta uppgifter från alla stationer.

## Lgr22 (matematik 7–9)
- **MA.7-9.5.4** Räta linjens ekvation och förändringstakt. Användning av räta linjens ekvation för att beskriva samband.
- **MA.7-9.5.5** Funktioner och hur de används för att beskriva samband och förändring samt undersöka förändringstakt. Hur funktioner uttrycks i form av grafer, tabeller och funktionsuttryck.
- **MA.7-9.5.3** Procent och förändringsfaktor för att uttrycka förändring samt beräkningar med procent i vardagliga situationer och inom olika ämnesområden.
- **MA.7-9.4.3** Tabeller, diagram och grafer samt hur de tolkas och används för att beskriva resultat av egna och andras undersökningar, såväl med som utan digitala verktyg.
- **MA.7-9.6.3** Enkla matematiska modeller och hur de kan användas i olika situationer.

Samma id står i `curriculum.json` och i appens lärarvy.

## Integritet
Inget konto, ingen reklam, inga anrop utanför appen förutom Skolappars kodsnutt (`kotten.js`).
Stjärnor, nivåer och ljudval sparas bara på enheten. Ingen talsyntes. Mätningarna i stationen
Linjen i datan är påhittade men rimliga.
