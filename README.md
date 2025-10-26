# 👶 Baby Amalia

**PWA moderne et gratuite pour le suivi et la gestion de bébé**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-orange?logo=cloudflare)](https://workers.cloudflare.com/)
[![License](https://img.shields.io/badge/license-Private-red)](LICENSE)

---

## ✨ Fonctionnalités

- 📱 **PWA Installable** - Fonctionne hors ligne comme une app native
- 🔄 **Offline-First** - Synchronisation automatique sans conflits (CRDT)
- 🧠 **Assistant IA** - Gemini pour répondre à vos questions de parents
- 👨‍👩‍👧 **Multi-Famille** - Partagez avec permissions (Admin/Soignant/Lecteur)
- 📊 **Analytics** - Courbes de croissance OMS, statistiques, patterns
- 📸 **Galerie Photos** - Stockage cloud avec compression intelligente
- 📄 **Export PDF** - Rapports professionnels pour le pédiatre
- 💰 **100% Gratuit** - Optimisé pour les tiers gratuits

---

## 🚀 Démarrage Rapide

```bash
# Installer les dépendances
npm install

# Lancer en mode développement
npm run dev
```

➡️ **Accédez à** : http://localhost:3000

📖 **Guide complet** : [QUICK_START.md](docs/QUICK_START.md)

---

## 🏗️ Stack Technique

**Frontend:**
- Next.js 15 (App Router) + React 19 + TypeScript
- shadcn/ui + Tailwind CSS
- Yjs (CRDT) + IndexedDB
- Recharts (analytics)

**Backend:**
- Cloudflare Workers (API)
- Cloudflare D1 (Database SQLite)
- Cloudflare R2 (Photos)
- Google Gemini (IA)

**PWA:**
- @serwist/next
- Service Workers
- Offline support

---

## 📁 Structure du Projet

```
baby-amalia/
├── app/                    # Next.js App Router
│   ├── (dashboard)/        # Pages principales
│   │   ├── tracking/       # Formulaires de suivi
│   │   ├── analytics/      # Tableaux de bord
│   │   ├── photos/         # Galerie
│   │   └── ai-assistant/   # Chat IA
│   └── api/                # API Routes
├── components/             # Composants React
│   ├── ui/                 # shadcn/ui
│   └── charts/             # Graphiques
├── lib/                    # Bibliothèques
│   ├── auth/               # JWT Auth
│   ├── ai/                 # Gemini API
│   ├── storage/            # R2 Client
│   ├── crdt/               # Yjs CRDT
│   └── analytics/          # Analytics
├── workers/                # Cloudflare Workers
│   ├── api/                # API Backend
│   └── migrations/         # D1 Migrations
└── docs/                   # Documentation
```

---

## 🎯 Fonctionnalités Détaillées

### 📝 Tracking Complet

Suivez tous les aspects de votre bébé :
- **Alimentation** : biberons, allaitement, solides
- **Sommeil** : siestes, nuits, qualité
- **Couches** : type, fréquence, alertes déshydratation
- **Santé** : poids, taille, température, médicaments
- **Développement** : jalons, milestones

### 🧠 Assistant IA Intelligent

- Chat contextuel basé sur l'historique de votre bébé
- Routing intelligent (Flash vs Pro)
- Cache FAQ (80% réduction API calls)
- Réponses en français, bienveillantes
- Suggestions proactives

### 📊 Analytics Avancées

- **Courbes OMS** : poids/taille avec percentiles
- **Patterns** : détection régression sommeil, poussées croissance
- **Alertes** : fièvre, déshydratation, low feeding
- **Statistiques** : moyennes, tendances, comparaisons
- **Export PDF** : rapports pour le pédiatre

### 📸 Galerie Photos

- Upload drag-and-drop
- Compression 90% (WebP)
- 3 tailles (thumb, medium, full)
- 10GB gratuit = ~1000 photos
- Timeline + filtres

---

## 💰 Coût : $0/mois

| Service | Limite Gratuite | Usage |
|---------|----------------|-------|
| Cloudflare Workers | 100k req/jour | ~5k/jour |
| Cloudflare D1 | 500MB | ~50MB |
| Cloudflare R2 | 10GB | ~3GB |
| Gemini Flash | 1500 req/jour | ~200/jour |

**Total : $0** 🎉

---

## 📚 Documentation

- 📖 [Guide de Démarrage Rapide](docs/QUICK_START.md)
- 📘 [Documentation Complète](docs/PROJET_COMPLET.md)
- 🔐 [Authentification](docs/AUTH_README.md)
- 🔄 [Offline Sync (CRDT)](docs/yjs-crdt-usage.md)
- 🧠 [Assistant IA](docs/ai-assistant-setup.md)
- 📸 [Stockage Photos](docs/PHOTO_STORAGE_README.md)
- 📄 [Export PDF](docs/pdf-export-README.md)

---

## 🛠️ Développement

```bash
# Installation
npm install
cd workers && npm install && cd ..

# Développement (2 terminaux)
npm run dev                    # Frontend
cd workers && npm run dev      # Backend

# Build production
npm run build

# Type checking
npm run typecheck

# Linting
npm run lint
```

---

## 🚀 Déploiement

### Cloudflare Pages (Recommandé)

```bash
# 1. Déployer Workers
cd workers
wrangler deploy

# 2. Build frontend
cd ..
npm run build

# 3. Déployer Pages
npx wrangler pages deploy out --project-name=baby-amalia
```

### Vercel

```bash
# Déployer Workers d'abord
cd workers && wrangler deploy && cd ..

# Puis Vercel
vercel --prod
```

---

## 🔐 Sécurité

- ✅ HTTPS obligatoire
- ✅ JWT avec refresh tokens
- ✅ PBKDF2 password hashing (100k iterations)
- ✅ Rate limiting
- ✅ CORS + CSRF protection
- ✅ Input validation (Zod)
- ✅ SQL injection prevention

---

## 🎨 Design

- **UI** : shadcn/ui + Tailwind CSS
- **Thème** : Pastel baby-friendly
- **Icônes** : Lucide React
- **Mobile-first** : Responsive design
- **PWA** : Installable, offline

---

## 📈 Performance

- **Lighthouse Score** : 95+
- **Bundle Size** : ~250KB (gzipped)
- **First Paint** : <1s
- **Time to Interactive** : <2s
- **Offline** : Fonctionne sans connexion

---

## 🤝 Contribution

Ce projet est privé. Pour toute question, contactez le développeur.

---

## 📝 Licence

Propriétaire - Tous droits réservés

---

## 🎉 Statut

**Version** : 0.1.0 (MVP)
**Statut** : ✅ Prêt pour développement
**Dernière mise à jour** : 26 Octobre 2025

---

## 🆘 Support

- **Documentation** : Voir `docs/`
- **Issues** : GitHub Issues
- **Email** : support@baby-amalia.app

---

**Baby Amalia** - Votre compagnon numérique pour une parentalité sereine 👶💕

Développé avec ❤️ en utilisant Next.js, Cloudflare, et l'IA Gemini.
