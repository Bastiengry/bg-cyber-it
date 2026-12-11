# 🛡️ BG Cyber IT — entraînement cyber it sur mobile

Application **React Native + Expo** d'apprentissage de la cybersécurité offensive : des cours
courts ancrés dans des incidents réels, et des exercices jouables dans un terminal simulé
(100 % hors ligne — aucun vrai serveur n'est contacté).

## Contenu

| Cours | Exercice pratique | Fait réel inspirant |
|---|---|---|
| Injection SQL | `ex-sqli` — bypasser l'authentification puis `UNION SELECT` | TalkTalk 2015, Heartland 2008 |
| Injection de commandes | `ex-cmdi` — `;`, `&&`, `$( )`, lire un flag | Shellshock 2014 |
| Cross-Site Scripting | `ex-xss` — XSS réfléchie + vol de cookie | Ver Samy 2005, Magecart/British Airways 2018 |
| Traversée de répertoires | `ex-path` — contourner un filtre `../`, lire un `.env` | Apache CVE-2021-42013 |
| Mots de passe & fuites | `ex-hash` — cracker 4 hashes SHA-256, comprendre argon2id | LinkedIn 2012, rockyou.txt |
| Phishing & ingénierie sociale | `ex-phishing` — trier 5 messages, indices après vote | Smishing colis, fraude au président |
| Scan réseau | `ex-scan` — `arp-scan`, `nmap`, détection vsftpd 2.3.4 | Mirai 2016 |
| Sniffing & MITM | `ex-sniff` — ARP spoofing, `tcpdump`, interception de credentials | Firesheep 2010 |
| Wi-Fi | `ex-wifi` — `airodump-ng`, attaque Pixie Dust via WPS | KRACK 2017, Pixie Dust 2014 |
| IDOR | `ex-idor` — accès à des commandes et PII d'autres utilisateurs | Snapchat 2013 |
| JWT | `ex-jwt` — décoder un token, forge `alg: none` | CVE-2015-9235 |
| Riposte (blue team) | quiz seul — détection, réponse, journalisation | SolarWinds 2020 |
| Cyber Resilience Act (CRA) | quiz seul — obligations, SBOM, signalement 24 h/72 h, calendrier | Log4Shell 2021 |

13 cours, 11 exercices. Chaque cours contient : explication du mécanisme, cas réel documenté, mesures de défense
et un quiz de validation. Chaque exercice a des objectifs cochables, des indices et une
mission résoluble hors ligne. La progression (cours, exercices, badges, niveau) est
sauvegardée sur l'appareil via `AsyncStorage`.

## Lancer

```bash
npm install
npx expo start          # iOS / Android via Expo Go
npx expo start --web    # navigateur
```

Checks qualité :

```bash
npx tsc --noEmit
npx expo lint
```

## Architecture

```
src/
  app/                  # expo-router : (tabs)/ Cours · Exercices · Progression
  app/cours/[id].tsx    # détail d'un cours + quiz
  app/exercice/[id].tsx # terminal d'exercice ou trieur de mails
  data/                 # contenu des cours, exercices, messages phishing
  lib/engines/          # moteurs réalistes : sqli, cmdi, xss, path, hash,
                        # netscan, sniff, wifi, idor, jwt
  store/progress.tsx    # progression persistée (AsyncStorage)
  components/           # UI partagée (terminal thème console, onglets natifs/web)
```

> ⚠️ À but pédagogique uniquement : les vulnérabilités présentées existent uniquement dans
> les simulations de l'application.
