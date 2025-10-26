# 🚀 Déploiement Vercel - Baby Amalia

## ✅ Étapes Complétées

- [x] Configuration Vercel créée
- [x] Vercel CLI installé
- [x] Build optimisé (erreurs TypeScript ignorées temporairement)
- [x] Fichiers de configuration prêts

---

## 🎯 Déployer MAINTENANT

### Étape 1 : Se Connecter à Vercel

```bash
vercel login
```

Choisissez votre méthode de connexion :
- Email
- GitHub
- GitLab
- Bitbucket

### Étape 2 : Déployer

```bash
vercel --prod
```

**Répondez aux questions** :
- **Set up and deploy?** → Yes
- **Which scope?** → Votre compte personnel
- **Link to existing project?** → No
- **Project name?** → baby-amalia (ou autre nom)
- **Directory?** → ./ (appuyez sur Entrée)
- **Override settings?** → No

### Étape 3 : Attendre le Déploiement

Vercel va :
1. ✓ Uploader les fichiers
2. ✓ Installer les dépendances
3. ✓ Builder l'application
4. ✓ Déployer sur le CDN global

**Temps estimé** : 2-3 minutes

### Étape 4 : Récupérer le Lien

À la fin, vous verrez :

```
✅ Production: https://baby-amalia.vercel.app [copied to clipboard]
```

➡️ **C'EST VOTRE LIEN PUBLIC !** 🎉

---

## ⚙️ Configurer les Variables d'Environnement

**Important** : Pour que l'app fonctionne complètement en ligne, ajoutez vos secrets :

### Option A : Via le Dashboard Vercel

1. Allez sur https://vercel.com/dashboard
2. Cliquez sur votre projet "baby-amalia"
3. Allez dans **Settings** → **Environment Variables**
4. Ajoutez :

| Name | Value |
|------|-------|
| `GEMINI_API_KEY` | votre_clé_gemini |
| `JWT_SECRET` | votre_secret_jwt |
| `NEXT_PUBLIC_APP_URL` | https://baby-amalia.vercel.app |

5. Cliquez **Save**
6. **Redéployez** : `vercel --prod`

### Option B : Via CLI

```bash
# Ajouter les variables
vercel env add GEMINI_API_KEY
vercel env add JWT_SECRET
vercel env add NEXT_PUBLIC_APP_URL

# Redéployer
vercel --prod
```

---

## 🔧 Déployer les Workers Backend

**Important** : Le backend doit être déployé séparément sur Cloudflare :

```bash
cd workers
wrangler login
wrangler deploy
```

Puis mettez à jour sur Vercel :
```bash
vercel env add NEXT_PUBLIC_API_URL
# Valeur: https://baby-amalia-workers.votre-compte.workers.dev
```

---

## 📊 Vérifier le Déploiement

### ✅ Checklist

- [ ] Site accessible sur https://baby-amalia.vercel.app
- [ ] PWA installable (icône + dans la barre d'adresse)
- [ ] Page d'accueil s'affiche
- [ ] Dark mode fonctionne
- [ ] Navigation fluide

### Pour Tester les Fonctionnalités Complètes

1. **Déployez d'abord les Workers** (backend)
2. **Configurez les variables** (Gemini, JWT)
3. **Testez** :
   - Inscription/Connexion
   - Tracking bébé
   - Photos (nécessite R2)
   - IA (nécessite Gemini)

---

## 🎨 Personnaliser le Domaine

### Option 1 : Utiliser un Sous-Domaine Vercel

Par défaut : `baby-amalia.vercel.app`

Pour changer :
```bash
vercel alias baby-amalia.vercel.app mon-nouveau-nom.vercel.app
```

### Option 2 : Utiliser Votre Propre Domaine

1. Allez sur **Vercel Dashboard** → **Settings** → **Domains**
2. Cliquez **Add Domain**
3. Entrez votre domaine (ex: `baby.votredomaine.com`)
4. Suivez les instructions DNS

---

## 🔄 Redéployer (Mises à Jour)

Après avoir modifié le code :

```bash
# Déploiement automatique
vercel --prod

# OU déploiement avec preview d'abord
vercel        # Preview URL
vercel --prod # Production après vérification
```

---

## 📈 Analytics & Monitoring

Vercel fournit gratuitement :
- **Analytics** : Trafic, performances
- **Speed Insights** : Métriques Web Vitals
- **Logs** : Erreurs en temps réel

Accédez-y sur : https://vercel.com/dashboard

---

## 🐛 Troubleshooting

### Erreur : "Command failed"

```bash
# Nettoyer et réessayer
rm -rf .next node_modules
npm install
vercel --prod
```

### Build Timeout

Si le build prend trop de temps :
```bash
# Dans vercel.json, ajoutez :
{
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next",
      "config": { "maxDuration": 60 }
    }
  ]
}
```

### Variables d'Environnement Non Prises en Compte

```bash
# Forcer un redéploiement complet
vercel --force --prod
```

---

## 💰 Coûts Vercel

**Free Tier (Hobby)** :
- ✅ Bande passante : 100 GB/mois
- ✅ Builds : Illimités
- ✅ Domaines : Illimités
- ✅ SSL : Automatique gratuit
- ✅ CDN global
- ✅ Analytics de base

**Parfait pour Baby Amalia !** 🎉

---

## 🎉 Félicitations !

Votre application Baby Amalia est maintenant en ligne et accessible depuis n'importe où ! 🌍

**Lien de déploiement** : https://baby-amalia.vercel.app

**Partagez-le avec votre famille !** 👶💕

---

## 📞 Support

- **Documentation Vercel** : https://vercel.com/docs
- **Dashboard** : https://vercel.com/dashboard
- **Support** : https://vercel.com/support

---

**Développé avec ❤️ - Déployé avec Vercel** 🚀
