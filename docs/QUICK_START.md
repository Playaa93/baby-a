# 🚀 Baby Amalia - Guide de Démarrage Rapide

Ce guide vous permettra de lancer Baby Amalia en **moins de 15 minutes**.

---

## ⚡ Démarrage Ultra-Rapide (5 minutes)

### 1. Installation des dépendances

```bash
# À la racine du projet
npm install

# Dans le dossier workers
cd workers
npm install
cd ..
```

### 2. Démarrage en mode développement

```bash
# Terminal 1 : Frontend Next.js
npm run dev

# Terminal 2 : Backend Cloudflare Workers (dans un nouveau terminal)
cd workers
npm run dev
```

✅ **Accédez à** : http://localhost:3000

> **Note** : En mode dev, l'app fonctionne avec des données mockées. Pour utiliser les vraies fonctionnalités (DB, R2, IA), suivez la configuration complète ci-dessous.

---

## 🔧 Configuration Complète (15 minutes)

### Étape 1 : Compte Cloudflare (gratuit)

1. Créez un compte sur https://dash.cloudflare.com/sign-up
2. Installez Wrangler CLI :
```bash
npm install -g wrangler
wrangler login
```

### Étape 2 : Créer les ressources Cloudflare

```bash
cd workers

# 1. Créer la base de données D1
wrangler d1 create baby-amalia-db
# ➜ Notez le database_id retourné

# 2. Appliquer le schéma
wrangler d1 execute baby-amalia-db --file=migrations/0001_initial_schema.sql
wrangler d1 execute baby-amalia-db --file=migrations/0002_indexes.sql

# 3. Créer le bucket R2 pour les photos
wrangler r2 bucket create baby-amalia-photos

# 4. Créer le namespace KV pour rate limiting
wrangler kv:namespace create baby-amalia-kv
# ➜ Notez le id retourné
```

### Étape 3 : Configurer `wrangler.toml`

Éditez `workers/wrangler.toml` et remplacez les placeholders :

```toml
[[d1_databases]]
binding = "DB"
database_name = "baby-amalia-db"
database_id = "VOTRE_DATABASE_ID_ICI"  # ← Mettez l'ID de l'étape 2

[[r2_buckets]]
binding = "PHOTOS"
bucket_name = "baby-amalia-photos"

[[kv_namespaces]]
binding = "RATE_LIMITER"
id = "VOTRE_KV_ID_ICI"  # ← Mettez l'ID de l'étape 2
```

### Étape 4 : Générer JWT Secret

```bash
# Générer un secret aléatoire
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copiez le résultat et :

```bash
# Définir le secret (production)
wrangler secret put JWT_SECRET
# Collez la valeur générée

# Pour le dev local, créez workers/.dev.vars
echo "JWT_SECRET=VOTRE_SECRET_ICI" > .dev.vars
```

### Étape 5 : Gemini API (IA)

1. Allez sur https://aistudio.google.com/app/apikey
2. Créez une clé API gratuite
3. Ajoutez-la à `workers/.dev.vars` :

```bash
echo "GEMINI_API_KEY=VOTRE_CLE_GEMINI" >> .dev.vars
```

### Étape 6 : Variables d'environnement Next.js

Créez `.env.local` à la racine :

```bash
# Copier le template
cp .env.example .env.local
```

Éditez `.env.local` :

```env
# Cloudflare (même valeurs que wrangler.toml)
CLOUDFLARE_ACCOUNT_ID=votre_account_id
CLOUDFLARE_D1_DATABASE_ID=votre_database_id
CLOUDFLARE_R2_BUCKET_NAME=baby-amalia-photos

# Gemini AI
GEMINI_API_KEY=votre_gemini_api_key

# JWT (même secret que Workers)
JWT_SECRET=votre_jwt_secret

# Next.js
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8787
```

### Étape 7 : Lancer l'application

```bash
# Terminal 1 : Frontend
npm run dev

# Terminal 2 : Backend Workers
cd workers
npm run dev
```

✅ **Accédez à** : http://localhost:3000

---

## 🧪 Tester l'Application

### 1. Inscription d'un utilisateur

```bash
curl -X POST http://localhost:8787/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "papa@example.com",
    "password": "Password123!",
    "firstName": "Jean",
    "lastName": "Dupont"
  }'
```

### 2. Connexion

```bash
curl -X POST http://localhost:8787/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "papa@example.com",
    "password": "Password123!"
  }'
```

Copiez le `accessToken` retourné.

### 3. Ajouter un bébé

```bash
curl -X POST http://localhost:8787/api/v1/babies \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer VOTRE_TOKEN" \
  -d '{
    "name": "Amalia",
    "birthDate": "2025-04-15",
    "gender": "female"
  }'
```

---

## 📱 Utiliser l'Interface Web

1. Ouvrez http://localhost:3000
2. Cliquez sur **Inscription**
3. Créez votre compte
4. Ajoutez un bébé
5. Commencez à tracker :
   - Allez dans **Tracking**
   - Utilisez les **Quick Add** buttons
   - Ou remplissez les formulaires détaillés

---

## 📊 Fonctionnalités Disponibles

### ✅ En Local (Dev)
- [x] Inscription / Connexion
- [x] Tracking (biberons, couches, sommeil, etc.)
- [x] Sync offline (IndexedDB + Yjs)
- [x] Analytics & graphiques
- [x] Export PDF
- [x] PWA (mode hors ligne)

### 🌐 Avec Cloudflare Configuré
- [x] Base de données persistante (D1)
- [x] Photos dans le cloud (R2)
- [x] Assistant IA Gemini
- [x] Multi-device sync
- [x] Multi-utilisateurs

---

## 🚀 Déployer en Production

### Option A : Cloudflare Pages (Recommandé)

```bash
# 1. Build l'application
npm run build

# 2. Déployer les Workers
cd workers
wrangler deploy
cd ..

# 3. Déployer le frontend
npx wrangler pages deploy out --project-name=baby-amalia
```

### Option B : Vercel

```bash
# 1. Installer Vercel CLI
npm install -g vercel

# 2. Déployer les Workers d'abord
cd workers
wrangler deploy
cd ..

# 3. Déployer sur Vercel
vercel --prod
```

> **Important** : Mettez à jour `NEXT_PUBLIC_API_URL` avec l'URL de vos Workers déployés.

---

## 🐛 Résolution des Problèmes

### Erreur : "Database not found"
```bash
# Vérifiez que la DB est créée
wrangler d1 list

# Re-créez si nécessaire
cd workers
wrangler d1 create baby-amalia-db
wrangler d1 execute baby-amalia-db --file=migrations/0001_initial_schema.sql
```

### Erreur : "R2 bucket not found"
```bash
# Listez les buckets
wrangler r2 bucket list

# Créez le bucket
wrangler r2 bucket create baby-amalia-photos
```

### Erreur : "Invalid JWT"
```bash
# Vérifiez que le secret est identique dans :
# - workers/.dev.vars
# - .env.local
# - wrangler secret (production)

# Re-générez si nécessaire
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Le PWA ne s'installe pas
```bash
# En développement, le PWA est désactivé
# Pour tester :
npm run build
npm run start

# Puis ouvrez http://localhost:3000 en navigation privée
```

### Gemini API ne fonctionne pas
```bash
# Vérifiez la clé API
curl "https://generativelanguage.googleapis.com/v1/models?key=VOTRE_CLE"

# Si erreur 403, régénérez la clé sur :
# https://aistudio.google.com/app/apikey
```

---

## 📚 Prochaines Étapes

1. **Personnaliser** : Modifiez les couleurs, le logo, etc.
2. **Ajouter des utilisateurs** : Invitez la famille
3. **Importer des données** : Depuis d'autres apps
4. **Configurer les notifications** : Push notifications
5. **Backup** : Exportez régulièrement en PDF

---

## 🆘 Besoin d'Aide ?

- **Documentation complète** : `docs/PROJET_COMPLET.md`
- **Guides spécifiques** : `docs/` (auth, IA, photos, PDF, etc.)
- **GitHub Issues** : Créez une issue si problème
- **Logs Workers** : `wrangler tail` pour voir les logs en temps réel

---

## ✅ Checklist de Démarrage

- [ ] Node.js 18+ installé
- [ ] Dépendances npm installées
- [ ] Compte Cloudflare créé
- [ ] Wrangler CLI installé et authentifié
- [ ] D1 database créée et migrée
- [ ] R2 bucket créé
- [ ] KV namespace créé
- [ ] `wrangler.toml` configuré avec les IDs
- [ ] JWT secret généré et configuré
- [ ] Gemini API key obtenue
- [ ] `.env.local` créé et rempli
- [ ] `workers/.dev.vars` créé
- [ ] `npm run dev` fonctionne
- [ ] `cd workers && npm run dev` fonctionne
- [ ] http://localhost:3000 accessible
- [ ] Inscription/connexion testée
- [ ] Tracking testé

**Félicitations ! Baby Amalia est prête à être utilisée ! 🎉👶**
