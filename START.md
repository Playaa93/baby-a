# 🚀 Démarrer Baby Amalia - Guide Ultra-Rapide

## ⚡ Lancer l'Application MAINTENANT

### Étape 1 : Ouvrez 2 Terminaux

**Terminal 1 - Frontend** :
```bash
npm run dev
```

**Terminal 2 - Backend Workers** :
```bash
cd workers
npm run dev
```

### Étape 2 : Accédez à l'Application

➡️ **LIEN LOCAL** : **http://localhost:3000**

L'application sera accessible sur votre ordinateur !

---

## 🌐 Option 2 : Déployer en Ligne (Lien Public)

Pour avoir un vrai lien web accessible de partout :

### A. Déploiement Cloudflare Pages (Recommandé - GRATUIT)

```bash
# 1. Installer Wrangler
npm install -g wrangler

# 2. Se connecter à Cloudflare
wrangler login

# 3. Créer les ressources (suivez docs/FINAL_SETUP.md)
cd workers
wrangler d1 create baby-amalia-db
wrangler r2 bucket create baby-amalia-photos

# 4. Build
cd ..
npm run build

# 5. Déployer
npx wrangler pages deploy .next --project-name baby-amalia
```

➡️ Vous obtiendrez : **https://baby-amalia.pages.dev**

### B. Déploiement Vercel (Alternative - GRATUIT)

```bash
# 1. Installer Vercel CLI
npm install -g vercel

# 2. Déployer
vercel --prod
```

➡️ Vous obtiendrez : **https://baby-amalia.vercel.app**

---

## 🎯 Recommandation

**Pour tester maintenant** → Utilisez Option 1 (localhost:3000)

**Pour partager avec votre famille** → Déployez avec Cloudflare Pages ou Vercel

---

## ⚙️ Configuration Minimale Requise

Avant de déployer en ligne, configurez :

1. **JWT Secret** :
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

2. **Gemini API Key** :
- Allez sur https://aistudio.google.com/app/apikey
- Créez une clé gratuite

3. **Ajoutez dans `.env.local`** :
```env
JWT_SECRET=votre_secret_généré
GEMINI_API_KEY=votre_clé_gemini
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8787
```

---

## 🆘 Besoin d'Aide ?

- **Quick Start complet** : `docs/QUICK_START.md`
- **Déploiement** : `docs/FINAL_SETUP.md`
- **Documentation** : `docs/PROJET_COMPLET.md`

---

**C'est parti ! 🎉**
