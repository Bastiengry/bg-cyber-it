import type { Course } from './courses';

export const moreCourses: Course[] = [
  {
    id: 'scan-reseau',
    title: 'Reconnaissance & scanning réseau',
    emoji: '🗺️',
    level: 'Débutant',
    duration: '9 min',
    summary:
      'Avant d’attaquer, on cartographie : qui est vivant, quels ports, quelles versions — et pourquoi c’est décisif.',
    sections: [
      {
        title: '1. Les étapes de la découverte',
        body: [
          'Tout commence par la découverte : qui répond sur le sous-réseau ? Un arp-scan --localnet liste en secondes les hôtes actifs d’un LAN, par leurs adresses MAC.',
          'Vient ensuite nmap : un scan de ports dévoile les services (ssh, smb, http, ftp…). Chaque port ouvert est une porte potentielle.',
        ],
        code: 'arp-scan --localnet && nmap -sV 10.0.4.50',
      },
      {
        title: '2. La bête noire : les versions',
        body: [
          'Un service qui répond révèle souvent sa version (« vsftpd 2.3.4 », « Apache 2.4.49 »). Cette seule chaîne suffit : l’attaquant cherche un exploit public (CVE) correspondant.',
          'nmap -sV automatise cette correspondance version ↔ vulnérabilités connues (bases NVD/CVE).',
        ],
      },
      {
        title: '3. Changement d’échelle',
        body: [
          'Scanné par des milliers de bots en continu, Internet est cartographié en permanence (Shodan, Censys, ZoomEye). Le scan ne se déclenche pas : il tourne déjà.',
        ],
      },
    ],
    realCase: {
      title: 'Mirai — le botnet des objets connectés',
      year: '2016',
      impact: '400 000 appareils infectés, DDoS record de 1,2 Tbit/s contre Dyn : Twitter, Netflix, Spotify coupés',
      facts: [
        'Mirai scannait Internet en continu à la recherche d’objets connectés (caméras, routeurs) avec ~60 combinaisons de mots de passe par défaut.',
        'Rien de sophistiqué : de l’énumération systématique, à très grande échelle.',
        'Le code source a fuité ; ses variantes circulent encore aujourd’hui.',
        'Leçon : inventaire des équipements, pas d’accès admin depuis Internet, firmwares à jour.',
      ],
    },
    defenses: [
      'Inventaire strict des équipements (NAC) : rien ne se connecte sans être déclaré',
      'Cloisonner par VLAN strictement séparés (RH ≠ industriel ≠ invités)',
      'Alerter sur tout scan interne massif : la reconnaissance précède toujours l’exploitation',
      'Mettre à jour les firmwares et supprimer les services hérités (FTP, Telnet, SNMPv1)',
    ],
    quiz: [
      {
        question: 'Quel scan révèle les versions exactes des services ?',
        options: ['nmap', 'nmap -sV', 'arp-scan --localnet', 'ping 10.0.0.50'],
        answer: 1,
        explanation:
          '-sV interroge chaque service pour lire sa bannière/version — l’info qui permet de choisir un exploit public.',
      },
      {
        question: 'Un nmap massif en provenance d’une IP interne, c’est…',
        options: [
          'Normal, un collègue teste sans doute',
          'Sans risque tant que c’est interne',
          'Un événement critique : la reconnaissance précède toujours l’exploitation',
          'Du bruit réseau classique',
        ],
        answer: 2,
        explanation:
          'La reconnaissance est la phase obligatoire de toute attaque ; un scan interne suspect doit alerter immédiatement.',
      },
    ],
    exerciseId: 'ex-scan',
  },
  {
    id: 'sniffing-arp',
    title: 'Sniffing & ARP spoofing',
    emoji: '🕵️',
    level: 'Intermédiaire',
    duration: '9 min',
    summary:
      'Sur un LAN, ARP ne vérifie rien : une réponse forgée place l’attaquant au milieu des communications.',
    sections: [
      {
        title: '1. Le protocole qui fait trop confiance',
        body: [
          'ARP associe une IP à une adresse MAC via des annonces non authentifiées : le dernier qui parle est cru. En envoyant de fausses réponses (ARP poisoning), l’attaquant devient le relais du trafic.',
        ],
        code: 'arpspoof -i wlan0 -t 10.0.0.15 10.0.0.1',
      },
      {
        title: '2. Ce que l’on voit alors',
        body: [
          'Sur du HTTP (sans TLS), tout transite en clair : formulaires de connexion, cookies de session, messages. Le HTTPS chiffre le flux : le MITM ne voit que du brouillé — sauf s’il réussit à faire installer un faux certificat racine sur la victime.',
        ],
      },
      {
        title: '3. Le chaînon suivant',
        body: [
          'Le même MITM permet DNS spoofing (rediriger banque.fr vers un faux serveur) : c’est précisément le mode opératoire du groupe FIN7 dans les campagnes anti-entreprise via Wi-Fi mal protégés.',
        ],
      },
    ],
    realCase: {
      title: 'Firesheep — le vol de sessions grand public',
      year: '2010',
      impact: 'Vol de sessions Facebook, Twitter, Amazon… en un double-clic depuis n’importe quel Wi-Fi ouvert',
      facts: [
        'Eric Butler publie une extension Firefox qui écoute les Wi-Fi ouverts et récupère les cookies de session des sites non chiffrés.',
        'Des centaines de milliers de téléchargements en quelques semaines : la faille existait depuis des années, l’outil a fourni l’interface grand public.',
        'Face à l’ampleur, Google, Twitter puis Facebook ont déployé HTTPS par défaut ; HSTS (RFC 6797) devient centrale.',
        'Leçon : le chiffrement en transit est un choix structurel, pas une option.',
      ],
    },
    defenses: [
      'HTTPS + HSTS partout, y compris en interne',
      'Authentification des ports de switch (802.1X) : un client non autorisé ne reçoit pas d’IP',
      'Détection d’anomalies ARP (mac flapping, passerelle annoncée ailleurs)',
      'VPN pour tout accès sensible en dehors du LAN de confiance',
    ],
    quiz: [
      {
        question: 'Pourquoi l’ARP spoofing fonctionne-t-il ?',
        options: [
          'Le protocole ARP n’authentifie pas ses annonces',
          'Les switches relaient par broadcast',
          'Les OS répondent aux pings',
          'ARP utilise UDP',
        ],
        answer: 0,
        explanation:
          'Aucune signature ni confirmation : le protocole croit le dernier répondant, et le switch relaie fidèlement le mensonge.',
      },
      {
        question: 'La contre-mesure structurelle ?',
        options: [
          'Changer les mots de passe souvent',
          'Chiffrer tout le transit (HTTPS/HSTS, VPN) + 802.1X',
          'Désactiver ARP',
          'Filtrer les emails',
        ],
        answer: 1,
        explanation:
          'On ne « répare » pas ARP : on rend le contenu illisible (TLS) et on contrôle l’accès logique au réseau (802.1X).',
      },
    ],
    exerciseId: 'ex-sniff',
  },
  {
    id: 'wifi',
    title: 'Wi-Fi : WPA2, WPS et mains libres',
    emoji: '📶',
    level: 'Intermédiaire',
    duration: '9 min',
    summary:
      'WPA2 est solide en théorie : WPS mal implémenté, clés par défaut et routeurs oubliés ouvrent la porte. WPS mal implémenté, clés par défaut et routeurs oubliés ouvrent la porte.',
    sections: [
      {
        title: '1. Ce qui protège vraiment',
        body: [
          'WPA2 est solide : le protocole de handshake est correct depuis sa correction suite à KRACK (2017). Les fuites viennent presque toujours des marges : WPS activé, mots de passe par défaut et options « faciles » laissées par les FAI.',
          'Le PIN WPS n’utilise que 4 chiffres vérifiés en ligne : il est cassable en heures ; l’attaque Pixie Dust (2014) reconstruit ce PIN en quelques secondes sur des dizaines de firmwares.',
        ],
      },
      {
        title: '2. Le mode monitor : voir sans toucher',
        body: [
          'Une carte Wi-Fi en mode monitor capte TOUT le trafic radio du canal : les trames sont diffusées à tous, ce n’est pas une écoute « active ». airodump-ng cartographie ainsi les réseaux voisins sans s’associer.',
        ],
      },
      {
        title: '3. Changement d’échelle',
        body: [
          'KRACK (CVE-2017-13077) démontrait une faute de réinstauration de clé touchant presque tous les clients du marché (Windows, Android, iOS) — patchés très largement, la faille montrait l’importance d’auditer les PROTOCOLES et pas seulement les implémentations.',
        ],
      },
    ],
    realCase: {
      title: 'KRACK — l’attaque sur le handshake WPA2',
      year: '2017',
      impact: 'Tous les principaux OS du marché touchés, patchs déployés en urgence',
      facts: [
        'Mathy Vanhoef (KU Leuven) démontre la réutilisation d’un nonce dans le handshake WPA2 (4-way).',
        'En rejouant des messages, l’attaquant peut « réinitialiser » la clé de chiffrement et lire/décaler le flux.',
        'Les impacts portaient surtout sur Android et Linux (déchiffrement quasi total sur ces plateformes).',
        'Leçon : sécurité des protocoles = vérification mathématique + patchs ; jamais de « ce protocole est parfait ».',
      ],
    },
    defenses: [
      'Désactiver WPS sur les box et routeurs (PIN statistiquement cassable)',
      'WPA2/WPA3 avec passphrase longue et aléatoire (jamais la clé par défaut)',
      'Mettre à jour les firmwares : KRACK et Pixie Dust ont tous deux été corrigés',
      'Favoriser WPA3-SAE et les réseaux 802.1X en entreprise (par client, pas partagé)',
    ],
    quiz: [
      {
        question: 'Quel mécanisme annule souvent l’intérêt d’une longue passphrase WPA2 ?',
        options: ['WPA3', 'WPS activé avec Pin faible et vulnérable', 'Le canal Wi-Fi', 'Le téléphone du voisin'],
        answer: 1,
        explanation:
          'Le PIN WPS (4 chiffres utiles) est vérifiable en ligne ; avec Pixie Dust, la passphrase est déduite en secondes.',
      },
      {
        question: 'KRACK (2017) a démontré…',
        options: [
          'Que AES est cassé',
          'Qu’une implémentation du handshake WPA2 pouvait être pervertie',
          'Que le WPA3 diminue la sécurité',
          'Que le Wi-Fi n’utilise pas de chiffrement',
        ],
        answer: 1,
        explanation:
          'La faute était dans la gestion des nonces de réinstallation de clé, pas dans AES : ce sont les patchs clients qui ont corrigé.',
      },
    ],
    exerciseId: 'ex-wifi',
  },
  {
    id: 'idor',
    title: 'IDOR & contrôle d’accès',
    emoji: '🚪',
    level: 'Intermédiaire',
    duration: '8 min',
    summary:
      'L’API vérifie QUE vous êtes connecté… mais jamais QUE ce que vous demandez vous appartient.',
    sections: [
      {
        title: '1. Le mécanisme',
        body: [
          'IDOR = Insecure Direct Object Reference : l’application sert des ressources par leur identifiant ( /commandes/1024 ) sans vérifier que l’utilisateur authentifié en est le propriétaire.',
          'L’attaque est d’une banalité déconcertante : changer un nombre dans l’URL. C’est le bug le plus récompensé des programmes de bug bounty.',
        ],
        code: 'GET /api/commandes/1024  ->  données du compte CX-1024 sans être 1024',
      },
      {
        title: '2. Pourquoi ça passe les tests',
        body: [
          'Les tests fonctionnels vérifient « l’action marche ». Les tests de sécurité vérifient aussi « l’action est interdite aux autres » — souvent oubliés dans les projets pressés, surtout après un refactor d’API.',
        ],
      },
      {
        title: '3. La parade : l’autorisation par objet',
        body: [
          'Le contrôle doit être côté serveur, systématique, et basé sur le rattachement de la ressource à la session (ressource.clientId == session.userId) — jamais sur le secret de l’identifiant (les UUID n’aident qu’un peu).',
        ],
      },
    ],
    realCase: {
      title: 'Snapchat — l’API Find Friends',
      year: '2013',
      impact: '4,6 millions de numéros de téléphone extraits',
      facts: [
        'L’API Find Friends de Snapchat permet, en répétant les requêtes, de lier des numéros de téléphone à des comptes — énumération sans rate-limit.',
        'Des chercheurs ont alerté Snapchat ; avant le correctif, l’API a été massivement interrogée et les données publiées.',
        'Snapchat a été condamné ensuite par la FTC (accord de confidentialité 2014).',
        'Leçon : l’autorisation et le rate-limiting sont des contrôles serveur incontournables.',
      ],
    },
    defenses: [
      'Vérifier côté serveur, pour CHAQUE requête, la relation ressource ↔ session',
      'Éviter les identifiants séquentiels (UUID) — aide, mais ne remplace pas le contrôle',
      'Rate-limiting et alertes sur l’énumération (100 requêtes/minute sur le même pattern = alerte)',
      'Tests d’autorisation négatifs automatisés dans la CI (chaque endpoint : un test “accès refusé”)',
    ],
    quiz: [
      {
        question: 'Un UUID en identifiant suffit-il à prévenir l’IDOR ?',
        options: ['Oui, non devinables', 'Non : c’est une obscurité, pas un contrôle d’autorisation', 'Oui si on le rend long', 'Non',
        ],
        answer: 1,
        explanation: 'Les UUID freinent l’énumération par hasard, mais l’absence de contrôle de propriété demeure : un UUID fuyé = accès.',
      },
      {
        question: 'Le bon contrôle ?',
        options: [
          'Cacher les identifiants dans le front',
          'Vérifier côté serveur que la ressource appartient à la session',
          'Bloquer curl dans le WAF',
          'Utiliser des POST partout',
        ],
        answer: 1,
        explanation: 'L’autorisation par objet est une règle serveur systématique, jamais un secret côté client.',
      },
    ],
    exerciseId: 'ex-idor',
  },
  {
    id: 'jwt',
    title: 'JWT : quand la "signature" n’est pas vérifiée',
    emoji: '🎫',
    level: 'Avancé',
    duration: '9 min',
    summary:
      'Un jeton signé ne vaut que si l’algorithme et la clé sont imposés par le serveur — jamais par le client.',
    sections: [
      {
        title: '1. Anatomie d’un JWT',
        body: [
          'Trois segments Base64url : header (algorithme), payload (revendications), signature. Le payload n’est PAS chiffré : tout le monde peut le lire, personne ne doit pouvoir le modifier.',
          'La confiance repose sur un point unique : le serveur doit vérifier la signature avec SON algorithme et SA clé.',
        ],
        code: 'header.payload.signature\n{"alg":"HS256"}  {"sub":"utilisateur","role":"client"}  sig',
      },
      {
        title: '2. Les pièges classiques',
        body: [
          'alg=none : le jeton sans signature, accepté par des librairies mal configurées — l’attaquant efface la signature et escalade.',
          'Confusion HS256/RS256 : si le serveur accepte l’algorithme selon le header, une clé publique peut servir de clé HMAC et permettre de forger des jetons.',
          'Expiration / audience / émetteur non vérifiés : un jeton volé vit longtemps.',
        ],
      },
      {
        title: '3. La règle d’or',
        body: [
          'Côté serveur : liste blanche d’algorithmes (jamais celle du token), vérification de issuer/audience/exp, clés en rotation, jetons courts + refresh contrôlé. Les bibliothèques modernes (avec "_alg:"exit) aident mais la configuration reste la clé.',
        ],
      },
    ],
    realCase: {
      title: 'JWT « alg: none » et Auth0 (CVE-2015-9235)',
      year: '2015',
      impact: 'Des librairies et services ont accepté des jetons non signés — escalade de privilège directe',
      facts: [
        'De nombreuses implémentations ont suivi la spec « accepter par défaut » avant que les attaques (documentées par Tim McLean en 2015) ne démontrent la faille.',
        'Auth0 a publié CVE-2015-9235 : possibilité de passer des jetons HS256 en « none » sur des intégrations maladroites.',
        'Le pattern a depuis explosé : confusion d’algorithmes (RS256→HS256), révélées sur n’importe quelle stack.',
        'Leçon : la crypto n’est pas « par défaut sûre » — c’est la configuration serveur qui fait la sécurité.',
      ],
    },
    defenses: [
      'Liste blanche d’algorithmes côté serveur, indépendante du header du jeton',
      'Vérifier exp, iss, aud à chaque requête ; durées de vie courtes',
      'Clés en rotation (JWKS) et jamais de secrets dans le code client',
      'Rejeter tout jeton sans signature en production (audits de config)',
    ],
    quiz: [
      {
        question: 'Le payload d’ un JWT est-il secret ?',
        options: ['Oui, chiffré', 'Non : encodé, lisible par tous ; la signature protège l’intégrité', 'Oui si alg=none', 'Seulement avec RS256'],
        answer: 1,
        explanation: 'Base64url n’est pas du chiffrement : n’importe qui décode le payload. La signature seule empêche la modification.',
      },
      {
        question: 'Le bon réglage serveur ?',
        options: [
          'Faire confiance à l’alg du header',
          'Une liste blanche d’algorithmes imposée indépendamment du jeton',
          'Désactiver la signature en interne',
          'Utiliser des clés faibles pour la brièveté',
        ],
        answer: 1,
        explanation: 'C’est l’attaque du header modifié : l’algorithme vient du serveur, jamais du jeton.',
      },
    ],
    exerciseId: 'ex-jwt',
  },
  {
    id: 'riposte',
    title: 'Blue team : détecter et répondre',
    emoji: '🛡️',
    level: 'Avancé',
    duration: '10 min',
    summary:
      'L’attaque finit toujours par se montrer : logs, alertes, isolement, puis leçons. Voici le cycle de riposte.',
    sections: [
      {
        title: '1. Détecter : les signaux faibles',
        body: [
          'Les intrusions laissent presque toujours un comportement anormal : scans internes, rafales d’authentifications échouées, trafic sortant inhabituel (exfiltration), secrets accédés à des horaires inhabituelles.',
          'Où regarder : logs d’authentification (Windows Event 4624/4625, auth.log), journaux d’accès web (code 200 sur payloads caractéristiques), flux réseau sortant (DNS !).',
        ],
      },
      {
        title: '2. Encaisser : le cycle de réponse',
        body: [
          'Le cycle NIST : préparation → détection/analyse → confinement → éradication → rétablissement → post-incident. Erreur fatale la plus courante : « nettoyage » immédiat avant d’avoir compris, ce qui détruit les traces.',
        ],
      },
      {
        title: '3. Le retour d’expérience',
        body: [
          'Chaque incident devient un contrôle : qui a réussi ? quel détecteur aurait cassé la chaîne ? quel exercice trompe l’équipe (test de phishing, exercice d’intrusion, chaos engineering de continuité) ?',
        ],
      },
    ],
    realCase: {
      title: 'SolarWinds — l’attaque par la chaîne d’approvisionnement',
      year: '2020',
      impact: '≈ 18 000 organisations ont téléchargé la backdoor ; espionage massif (agences US, sécurité, télécoms)',
      facts: [
        'Des attaquants ont compromis le pipeline de build de SolarWinds : la mise à jour « officielle » Orion embarquait un implant (SUNBURST).',
        'L’implant restait dormant des semaines et imitait le trafic C2 légitime (des noms de domaine imitant SolarWinds (avssunburst…)) — détection très difficile.',
        'Découverte par la société de sécurité FireEye… qui s’est retrouvée piratée elle-même et a fait remonter l’alerte.',
        'Leçon : le blue team moderne travaille sur la chaîne (SBOM, validation d’intégrité, détection comportementale), pas seulement sur les frontières.',
      ],
    },
    defenses: [
      'Centraliser et CORRÉLER les logs (SIEM) : un événement isolé est invisible, une série clignote',
      'Tester : simulations d’incident, exercices de crise sur table, red team/blue team',
      'Backups isolés et testés (immutables) contre les ransomwares',
      'Plan de réponse écrit : qui décide quoi, numéros d’urgence, avocat/DFIR référencé',
    ],
    quiz: [
      {
        question: 'Première erreur classique lors d’un incident ?',
        options: [
          'Constater le scope avant d’agir',
          'Réinitialiser/“nettoyer” immédiatement avant d’avoir compris, détruisant les preuves',
          'Prévenir le service juridique',
          'Isoler la machine compromise',
        ],
        answer: 1,
        explanation: 'Sans analyse préalable on perd forensique + compréhension de l’étendue ; on isole d’abord, on remet en état après.',
      },
      {
        question: 'Quel signal n’augure PAS d’une exfiltration de données ?',
        options: [
          'Requêtes DNS bizarres vers des domaines imitateurs',
          'Volume sortant anormal à 3h du matin',
          'Une mise à jour de signature antivirus installée',
          'Accès administrateur depuis un pays jamais vu',
        ],
        answer: 2,
        explanation: 'Les trois autres sont des marqueurs comportementaux d’exfiltration ; la signature AV à jour au contraire montre une réponse saine du contrôle.',
      },
    ],
    exerciseId: undefined,
  },
  {
    id: 'cyber-resilience-act',
    title: 'Cyber Resilience Act (CRA)',
    emoji: '🇪🇺',
    level: 'Intermédiaire',
    duration: '10 min',
    summary:
      'Le règlement européen qui rend la sécurité obligatoire pour tout produit numérique vendu dans l’UE : conception sécurisée, gestion des vulnérabilités, signalement sous 24 h.',
    sections: [
      {
        title: '1. Ce que c’est',
        body: [
          'Le Cyber Resilience Act est le règlement (UE) 2024/2847. Publié au Journal officiel le 20 novembre 2024, il est entré en vigueur le 10 décembre 2024. Comme c’est un règlement et non une directive, il s’applique directement dans tous les États membres, sans loi de transposition.',
          'Il vise les « produits comportant des éléments numériques » : logiciels et matériels connectés, du routeur domestique à l’application mobile en passant par le firmware d’une caméra, dès qu’ils sont mis sur le marché européen.',
          'Le marquage CE atteste désormais aussi de la cybersécurité : un produit non conforme peut être retiré du marché.',
        ],
      },
      {
        title: '2. Le calendrier',
        body: [
          '11 juin 2026 : début des règles sur les organismes d’évaluation de la conformité.',
          '11 septembre 2026 : obligation de signaler les vulnérabilités activement exploitées et les incidents graves. Elle s’applique déjà, y compris aux produits mis sur le marché avant cette date.',
          '11 décembre 2027 : application complète, avec les exigences essentielles, l’évaluation de conformité et le marquage CE.',
        ],
      },
      {
        title: '3. Qui est concerné, qui ne l’est pas',
        body: [
          'Les fabricants portent l’essentiel des obligations. Importateurs et distributeurs doivent vérifier que le produit porte le marquage CE et que sa documentation est complète.',
          'Sont exclus les secteurs déjà couverts par leur propre réglementation : dispositifs médicaux, véhicules, aviation, équipements marins, ainsi que les produits développés exclusivement pour la défense ou la sécurité nationale.',
          'Le logiciel libre développé hors de toute activité commerciale n’est pas visé. Les fondations qui soutiennent durablement des projets open source utilisés commercialement (« stewards ») ont un régime allégé : politique de cybersécurité et coopération avec les autorités.',
          'Le SaaS pur relève plutôt de NIS2. Le CRA ne couvre un traitement à distance que s’il est indispensable au fonctionnement du produit, par exemple le cloud d’une caméra connectée.',
        ],
      },
      {
        title: '4. Les exigences essentielles (annexe I)',
        body: [
          'Sécurité dès la conception : aucune vulnérabilité exploitable connue au moment de la mise sur le marché, configuration sécurisée par défaut, réduction de la surface d’attaque.',
          'Protection contre les accès non autorisés (authentification, gestion des identités), confidentialité et intégrité des données, minimisation des données, journalisation des événements de sécurité.',
          'Mises à jour de sécurité gratuites pendant toute la période de support, qui dure en principe au moins 5 ans (moins si la durée d’utilisation prévue du produit est plus courte). Quand c’est possible, elles doivent être distribuées séparément des évolutions fonctionnelles.',
          'Gestion des vulnérabilités : SBOM (inventaire des composants, au moins les dépendances de premier niveau, dans un format lisible par machine), politique de divulgation coordonnée et point de contact pour les signalements.',
        ],
        code: '# Générer un SBOM CycloneDX d’un projet npm\nnpx @cyclonedx/cyclonedx-npm --output-file sbom.json',
      },
      {
        title: '5. Signaler : 24 h, 72 h, puis rapport final',
        body: [
          'Vulnérabilité activement exploitée : alerte précoce sous 24 h, notification détaillée sous 72 h, rapport final au plus tard 14 jours après la mise à disposition d’un correctif.',
          'Incident grave affectant la sécurité du produit : alerte sous 24 h, notification sous 72 h, rapport final sous un mois.',
          'Les signalements passent par la plateforme unique gérée par l’ENISA et vont au CSIRT coordinateur du pays (en France, l’ANSSI via le CERT-FR). Le fabricant doit aussi informer les utilisateurs touchés et leur indiquer les mesures à prendre.',
        ],
      },
      {
        title: '6. Classes de produits et sanctions',
        body: [
          'Par défaut (la grande majorité des produits), le fabricant réalise lui-même l’évaluation de conformité.',
          'Les produits « importants » de classe I (navigateurs, gestionnaires de mots de passe, VPN, systèmes d’exploitation, routeurs…) doivent appliquer une norme harmonisée, sinon passer par un tiers. Ceux de classe II (hyperviseurs, pare-feu, IDS/IPS…) doivent toujours passer par un tiers. Les produits « critiques » (cartes à puce, passerelles de compteurs intelligents…) pourront être soumis à une certification européenne.',
          'Les amendes vont jusqu’à 15 M€ ou 2,5 % du chiffre d’affaires mondial pour le non-respect des exigences essentielles, 10 M€ ou 2 % pour les autres obligations, et 5 M€ ou 1 % pour des informations inexactes fournies aux autorités.',
        ],
      },
    ],
    realCase: {
      title: 'Log4Shell (CVE-2021-44228), la faille qui a motivé le SBOM',
      year: '2021',
      impact: 'Une exécution de code à distance notée CVSS 10 dans Log4j, une bibliothèque Java présente dans des milliers de produits',
      facts: [
        'Rendue publique le 9 décembre 2021, la faille était exploitable avec une simple chaîne ${jndi:ldap://…} écrite dans un journal.',
        'Des scans massifs ont commencé dans les heures qui ont suivi. Beaucoup d’éditeurs ont mis des jours, voire des semaines, à savoir si leurs produits embarquaient Log4j.',
        'Sans inventaire des composants, il est impossible de répondre vite à la question « suis-je touché ? ». C’est ce que le SBOM exigé par le CRA doit permettre.',
        'Les correctifs n’ont souvent jamais atteint les équipements embarqués en fin de support, d’où l’obligation de support d’au moins 5 ans.',
      ],
    },
    defenses: [
      'Faire l’inventaire des produits concernés et les classer (par défaut, classe I, classe II, critique) dès maintenant',
      'Générer un SBOM à chaque build (CycloneDX ou SPDX) et le croiser automatiquement avec les bases de CVE',
      'Publier une politique de divulgation coordonnée (fichier security.txt, adresse de contact dédiée)',
      'Préparer un processus de signalement 24 h / 72 h avec des rôles et des modèles prêts à l’emploi : il s’applique depuis septembre 2026',
      'Annoncer et budgéter la période de support des mises à jour de sécurité, d’au moins 5 ans',
      'Intégrer la sécurité au cycle de développement : analyse de risques, revue de code, tests, configuration sécurisée par défaut',
    ],
    quiz: [
      {
        question: 'Un fabricant découvre qu’une vulnérabilité de son produit est activement exploitée. Quel est son premier délai ?',
        options: [
          'Une alerte précoce sous 24 h',
          'Une notification sous 72 h seulement',
          'Un rapport sous 14 jours',
          'Aucun délai si un correctif est en préparation',
        ],
        answer: 0,
        explanation:
          'Le CRA impose une alerte précoce sous 24 h, puis une notification sous 72 h, puis un rapport final au plus tard 14 jours après la mise à disposition du correctif.',
      },
      {
        question: 'Quel élément le CRA exige-t-il pour savoir rapidement si un produit embarque un composant vulnérable ?',
        options: ['Un pentest annuel', 'Un SBOM', 'Une certification ISO 27001', 'Un bug bounty'],
        answer: 1,
        explanation:
          'Le SBOM (Software Bill of Materials) recense les composants du produit, au minimum les dépendances de premier niveau, dans un format lisible par machine. C’est la leçon tirée de Log4Shell.',
      },
      {
        question: 'Lequel de ces produits n’entre pas dans le champ du CRA ?',
        options: [
          'Une caméra IP vendue dans l’UE',
          'Une application mobile commerciale',
          'Un dispositif médical',
          'Un routeur Wi-Fi domestique',
        ],
        answer: 2,
        explanation:
          'Les dispositifs médicaux relèvent de leur propre réglementation (règlement MDR) et sont exclus du CRA, comme les véhicules et l’aviation.',
      },
      {
        question: 'À partir de quand toutes les obligations du CRA s’appliquent-elles ?',
        options: ['10 décembre 2024', '11 septembre 2026', '11 décembre 2027', '1er janvier 2030'],
        answer: 2,
        explanation:
          'Le texte est entré en vigueur le 10 décembre 2024. Le signalement s’applique depuis le 11 septembre 2026 et l’application complète débute le 11 décembre 2027.',
      },
    ],
    exerciseId: undefined,
  },
];

export function appendCourses(base: Course[]): Course[] {
  return [...base, ...moreCourses];
}
