# Funktionsverkstan

Funktionsverkstan is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://funktionsverkstan.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/funktionsverkstan

> Utmaning i matte för åk 7–9: linjära funktioner, räta linjens ekvation y = kx + m, lutning, grafer och exponentiell tillväxt – för dig som vill mer.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

Utmaning i matte för åk 7–9: linjära funktioner, räta linjens ekvation y = kx + m, lutning, grafer och exponentiell tillväxt – för dig som vill mer.

![Funktionsverkstan](https://www.skolappar.org/images/09d02898c763051f52d7409431f95c1f.png)

**Spela:** https://funktionsverkstan.skolappar.org · **På Skolappar:** [skolappar.org/app/funktionsverkstan](https://www.skolappar.org/app/funktionsverkstan) · öppen källkod (MIT)

## Om appen

Funktionsverkstan är en klurig matteapp för dig i åk 7–9 som vill ha en utmaning med funktioner, inte fler rutinuppgifter. Varje station börjar med en levande graf där du drar i reglage eller punkter och förutsäger vad som händer: räta linjen y = kx + m med lutning och skärning, grafer i vardagen med fart och kostnad, att anpassa en linje till mätningar, linjär mot exponentiell tillväxt med förändringsfaktor och ränta på ränta, och ett smakprov på andragradsfunktioner och parabler. Sedan klättrar uppgifterna från åk 7-nivå till Kluring (gymnasiet), med ledtrådar i tre steg, en förklaring av varför efter varje svar, och Utmaningar som går att lösa med tabell, graf eller ekvation. Appen tränar räta linjens ekvation och förändringstakt, funktioner som grafer, tabeller och uttryck, procentuell förändring och enkla matematiska modeller enligt Lgr22. Ingen inloggning, ingen reklam, inga timers.

## Läroplanen

Funktionsverkstan följer Lgr22 och tränar det här centrala innehållet:

- **Matematik, åk 7–9 – Sannolikhet och statistik:** Tabeller, diagram och grafer samt hur de tolkas och används för att beskriva resultat av egna och andras undersökningar, såväl med som utan digitala verktyg. (MA.7-9.4.3)
- **Matematik, åk 7–9 – Samband och förändring:** Procent och förändringsfaktor för att uttrycka förändring samt beräkningar med procent i vardagliga situationer och inom olika ämnesområden. (MA.7-9.5.3)
- **Matematik, åk 7–9 – Samband och förändring:** Räta linjens ekvation och förändringstakt. Användning av räta linjens ekvation för att beskriva samband. (MA.7-9.5.4)
- **Matematik, åk 7–9 – Samband och förändring:** Funktioner och hur de används för att beskriva samband och förändring samt undersöka förändringstakt. Hur funktioner uttrycks i form av grafer, tabeller och funktionsuttryck. (MA.7-9.5.5)
- **Matematik, åk 7–9 – Problemlösning:** Enkla matematiska modeller och hur de kan användas i olika situationer. (MA.7-9.6.3)

## Om Skolappar

Funktionsverkstan är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Funktionsverkstan körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Kör lokalt

Vanlig HTML, CSS och JavaScript utan byggsteg. Servera mappen med valfri webbserver:

```bash
python3 -m http.server 8080
```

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

## Integritet

Inget konto, ingen reklam, inga anrop utanför appen förutom Skolappars kodsnutt (`kotten.js`).
Stjärnor, nivåer och ljudval sparas bara på enheten. Ingen talsyntes. Mätningarna i stationen
Linjen i datan är påhittade men rimliga.

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
