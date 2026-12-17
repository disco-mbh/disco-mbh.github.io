# DISCO — sito del gruppo

Sito statico: niente da installare, niente da compilare. Tutti i contenuti stanno nei file della cartella **`data/`**: per aggiornare il sito si modificano quelli, direttamente dal browser su GitHub.

## Messa online (una volta sola, ~10 minuti)

> **Importante:** il sito deve appartenere a un'**organizzazione** GitHub, non al vostro account personale.
> Se il repository sta sotto il vostro account (indirizzo `github.com/<vostro-utente>/...`), il sito
> finisce su `<vostro-utente>.github.io/...` e resta legato al vostro profilo.

1. **Account.** Ognuno di voi tre si crea un account su <https://github.com/signup>.
2. **Organizzazione.** Uno di voi clicca il **"+"** in alto a destra → *New organization* → piano **Free**.
   Il nome dell'organizzazione diventa l'indirizzo del sito: per esempio `disco-mbh` → `https://disco-mbh.github.io`.
   Poi, nella pagina dell'organizzazione: *People → Invite member* e invitate gli altri due (come *Owner*).
3. **Repository dentro l'organizzazione.** Dalla pagina dell'**organizzazione** (non dal vostro profilo!)
   → *Repositories → New repository*. Controllate che nel menu **Owner** sia selezionata l'organizzazione
   e non il vostro nome utente. Nome del repository **esattamente** `<nome-organizzazione>.github.io`
   (es. `disco-mbh.github.io`) → *Public* → *Create repository*.
4. **Caricate i file.** Nel repository vuoto cliccate *uploading an existing file* e trascinate **il contenuto**
   della cartella `disco-site` (non la cartella stessa: `index.html` deve stare al primo livello) → *Commit changes*.
   - Il file `.nojekyll` è nascosto e il trascinamento spesso lo salta. Non è indispensabile, ma conviene crearlo:
     *Add file → Create new file*, nome `.nojekyll`, contenuto vuoto, *Commit*.
5. **Accendete GitHub Pages.** *Settings → Pages → Build and deployment → Source: Deploy from a branch →
   Branch: `main`, cartella `/ (root)` → Save*.
6. Dopo 1–2 minuti il sito è online su `https://<nome-organizzazione>.github.io`.

### Avete già fatto una prova sotto il vostro account personale?

Cancellatela prima di cominciare, così non resta online un doppione: aprite quel repository →
*Settings* → in fondo, **Danger Zone → Delete this repository** → confermate. Poi seguite i passi qui sopra.

### Un indirizzo tutto vostro (facoltativo)

Per avere un indirizzo senza "github", tipo `disco-astro.org`:

1. Comprate un dominio (circa 10–15 € l'anno, per esempio su Namecheap, OVH o Aruba).
2. Su GitHub: *Settings → Pages → Custom domain* → scrivete il dominio → *Save*.
3. Nel pannello del sito dove avete comprato il dominio aggiungete i record DNS indicati da GitHub
   (quattro record `A` verso gli IP di GitHub Pages, oppure un `CNAME` verso `<nome-organizzazione>.github.io`
   per un sottodominio come `www`). Guida ufficiale:
   <https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site>
4. Quando il dominio risulta verificato, spuntate **Enforce HTTPS**.

GitHub continua a ospitare il sito, ma chi lo visita vede solo il vostro indirizzo.

## Come si aggiorna

Aprite il file in `data/` sul sito di GitHub → icona della matita (*Edit*) → modificate → *Commit changes*. Il sito si aggiorna in circa un minuto.

| Cosa volete cambiare | File |
|---|---|
| Nome, email, sottotitolo, Google Calendar | `data/config.yml` |
| Persone (aggiungere studenti, foto, link) | `data/people.yml` (foto in `assets/img/people/`) |
| Temi di ricerca | `data/research.yml` |
| Pubblicazioni del gruppo | `data/publications.yml` |
| Proposte di tesi | `data/theses.yml` |
| Conferenze che organizzate | `data/conferences.yml` |
| Riunioni (calendario) | `data/meetings.yml` |
| News in home | `data/news.yml` |
| Colori e font | `assets/css/style.css` (in cima al file) |

### Le tre regole del formato YAML

1. **L'indentazione conta**: usate spazi (non tab) e copiate sempre un blocco esistente come modello.
2. Ogni voce di una lista comincia con `- ` (trattino e spazio).
3. Se un testo contiene `:` o `#`, mettetelo tra virgolette: `title: "Disc: the return"`.

Se sbagliate qualcosa, il sito mostra un banner rosso con il nome del file da correggere: nessun danno permanente, e GitHub conserva tutte le versioni precedenti (*History*).

Nei testi lunghi si può usare Markdown: `**grassetto**`, `*corsivo*`, `[link](https://...)`.

## Calendario delle riunioni

- In `data/meetings.yml` le riunioni ricorrenti si scrivono una volta sola con `repeat: weekly` / `biweekly` / `monthly` e `until:`; con `skip:` si saltano le festività.
- Ogni riunione ha un bottone **+ Calendar** che scarica un file `.ics` (si apre con Google Calendar, Outlook, Apple Calendar), e c'è un bottone per scaricarle tutte.
- In alternativa (o in aggiunta) potete incollare in `config.yml` il link di embed di un Google Calendar condiviso: comparirà in fondo alla pagina Meetings.

## Provarlo sul proprio computer (facoltativo)

Nella cartella del sito: `python3 -m http.server` e poi aprite <http://localhost:8000>. (Aprire `index.html` con doppio clic non funziona: il browser blocca la lettura dei file in `data/`.)

---
Immagine della home: illustrazione NASA/JPL-Caltech. Font: Fraunces e Inter (SIL Open Font License). Librerie incluse: js-yaml, marked (MIT).
