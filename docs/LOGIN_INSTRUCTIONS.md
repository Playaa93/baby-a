# 🔐 Instructions de Connexion - Baby Amalia

## ✅ Application Déployée avec Succès !

Votre application Baby Amalia est maintenant en ligne et opérationnelle.

### 🌐 URLs de l'Application

- **URL Principale**: https://baby-amalia.vercel.app/
- **Alias Alternatif**: https://baby-amalia-hazim-zukics-projects.vercel.app/
- **Dernier Déploiement**: https://baby-amalia-gqye9di13-hazim-zukics-projects.vercel.app

### 👑 Vos Identifiants Admin

```
Email:     h.zukic@hotmail.fr
Password:  5caycm3P!
Rôle:      Admin (Super Administrateur)
```

## 📱 Comment Se Connecter

### Option 1: Via le Navigateur Web

1. **Ouvrez l'URL**: https://baby-amalia.vercel.app/
2. Vous verrez la page d'accueil avec :
   - Le logo "Baby Amalia" en haut
   - Un formulaire de connexion à gauche
   - Les fonctionnalités de l'app à droite
3. **Entrez vos identifiants**:
   - Email: `h.zukic@hotmail.fr`
   - Mot de passe: `5caycm3P!`
4. **Cliquez sur "Se connecter"**
5. Vous serez redirigé vers le dashboard `/tracking`

### Option 2: Installation PWA (Recommandé)

#### Sur Mobile (Android/iOS):
1. Ouvrez https://baby-amalia.vercel.app/ dans Chrome/Safari
2. Recherchez l'option "Ajouter à l'écran d'accueil"
3. L'app s'installera comme une application native
4. Lancez-la depuis votre écran d'accueil

#### Sur Desktop (Chrome/Edge):
1. Ouvrez https://baby-amalia.vercel.app/
2. Cliquez sur l'icône d'installation dans la barre d'adresse (⊕)
3. Confirmez l'installation
4. L'app apparaîtra dans votre menu Applications

## 🎯 Après Connexion

Une fois connecté, vous aurez accès à :

### Navigation Principale
- **📊 Tracking** - Suivi des activités quotidiennes
  - Biberons, repas, allaitement
  - Couches et changes
  - Sommeil et siestes
  - Médicaments et vaccins

- **📸 Photos** - Galerie de moments précieux
  - Upload de photos
  - Organisation par date
  - Partage avec la famille

- **📈 Analytics** - Courbes de croissance OMS
  - Poids, taille, périmètre crânien
  - Comparaison avec courbes OMS
  - Export PDF pour pédiatre

- **🤖 Assistant IA** - Conseils Gemini
  - Questions sur le développement
  - Conseils santé
  - Suggestions personnalisées

### En Haut à Droite
- **👤 Votre profil** - Hazim Zukic (Admin)
- **🚪 Déconnexion** - Bouton pour se déconnecter

## 🔧 Dépannage

### Si vous ne voyez pas le formulaire de connexion :

1. **Videz le cache du navigateur**:
   - Chrome: Ctrl+Shift+Del → "Tout effacer"
   - Firefox: Ctrl+Shift+Del → "Cookies et cache"
   - Safari: Cmd+Option+E

2. **Essayez en navigation privée**:
   - Chrome: Ctrl+Shift+N
   - Firefox: Ctrl+Shift+P
   - Safari: Cmd+Shift+N

3. **Vérifiez que JavaScript est activé**:
   - Ouvrez la console (F12)
   - Recherchez des erreurs en rouge

4. **Testez un autre navigateur**:
   - Chrome, Firefox, Edge, Safari

### Si "Se connecter" ne fonctionne pas :

1. **Vérifiez vos identifiants**:
   - Email: `h.zukic@hotmail.fr` (exact)
   - Mot de passe: `5caycm3P!` (respectez majuscules)

2. **Ouvrez la console (F12)**:
   - Onglet "Console"
   - Recherchez des erreurs d'API

3. **Vérifiez l'API backend**:
   ```bash
   curl https://baby-amalia-api.hzukic.workers.dev/health
   ```
   Devrait retourner `"status": "healthy"`

## 📊 Architecture Technique

```
Frontend (Vercel)
└─ https://baby-amalia.vercel.app
   └─ Next.js 15 + React 19
   └─ PWA avec Service Worker
   └─ Auth: JWT tokens + localStorage

Backend (Cloudflare Workers)
└─ https://baby-amalia-api.hzukic.workers.dev
   └─ API REST (Hono)
   └─ Database: D1 (SQLite)
   └─ Auth: PBKDF2 + JWT
   └─ Storage: R2 (photos)
```

## 🔒 Sécurité

- ✅ Tokens JWT avec expiration (15 min)
- ✅ Refresh tokens valides 7 jours
- ✅ Mot de passe hashé (PBKDF2, 100k iterations)
- ✅ Rate limiting activé
- ✅ HTTPS obligatoire
- ✅ CORS configuré

## 📞 Support & Logs

### Vérifier l'état du système

```bash
# API Health Check
curl https://baby-amalia-api.hzukic.workers.dev/health

# Tester la connexion
node scripts/test-login.js

# Voir les logs Workers
cd workers && wrangler tail
```

### Informations Utiles

- **Vercel Dashboard**: https://vercel.com/dashboard
- **Cloudflare Dashboard**: https://dash.cloudflare.com/
- **Logs Workers**: `cd workers && wrangler tail`
- **Rebuild Frontend**: `npm run build && vercel --prod`

## 🎉 Prêt à Utiliser !

Votre application Baby Amalia est maintenant complètement opérationnelle avec :

- ✅ Frontend déployé sur Vercel
- ✅ Backend déployé sur Cloudflare Workers
- ✅ Base de données D1 configurée
- ✅ Compte Admin créé et fonctionnel
- ✅ Authentification JWT sécurisée
- ✅ PWA installable
- ✅ Mode offline fonctionnel

**Connectez-vous maintenant**: https://baby-amalia.vercel.app/

---

**Dernière mise à jour**: 2025-10-26
**Status**: ✅ Production Ready
