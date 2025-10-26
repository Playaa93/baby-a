'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Baby, Heart, TrendingUp, Camera, MessageCircle } from 'lucide-react';
import { signIn as authSignIn, signUp as authSignUp } from '@/lib/auth/client';

export default function Home() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        // Login with custom auth
        await authSignIn(email, password);
        router.push('/tracking');
      } else {
        // Sign up with custom auth
        await authSignUp(name, email, password);
        router.push('/tracking');
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError(err instanceof Error ? err.message : 'Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900 dark:to-blue-900">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <Baby className="h-16 w-16 text-pink-500" />
            <h1 className="text-5xl font-bold ml-4 bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
              Baby Amalia
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            L'application PWA moderne pour suivre et gérer tous les aspects de votre bébé
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          {/* Auth Card */}
          <Card className="shadow-xl">
            <CardHeader>
              <CardTitle>{isLogin ? 'Connexion' : 'Inscription'}</CardTitle>
              <CardDescription>
                {isLogin
                  ? 'Connectez-vous pour accéder à votre espace'
                  : 'Créez un compte pour commencer'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="name">Nom complet</Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Marie Dupont"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required={!isLogin}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="marie@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                </div>

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-600"
                  disabled={loading}
                >
                  {loading ? 'Chargement...' : isLogin ? 'Se connecter' : "S'inscrire"}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                  }}
                  className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {isLogin ? "Pas encore de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
                </button>
              </form>
            </CardContent>
          </Card>

          {/* Features Card */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-pink-500" />
                  Fonctionnalités principales
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <TrendingUp className="h-5 w-5 text-purple-500 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold">Suivi de croissance</h3>
                    <p className="text-sm text-muted-foreground">
                      Poids, taille, périmètre crânien avec courbes de croissance
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Camera className="h-5 w-5 text-blue-500 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold">Album photo</h3>
                    <p className="text-sm text-muted-foreground">
                      Immortalisez chaque moment avec un album cloud sécurisé
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Baby className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold">Étapes importantes</h3>
                    <p className="text-sm text-muted-foreground">
                      Premier sourire, premiers pas, tous les moments clés
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <MessageCircle className="h-5 w-5 text-orange-500 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold">Journal partagé</h3>
                    <p className="text-sm text-muted-foreground">
                      Partagez avec la famille en toute sécurité
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-pink-500 to-purple-600 text-white">
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold mb-2">100% Sécurisé & Privé</h3>
                <p className="text-sm opacity-90">
                  Vos données sont chiffrées et stockées de manière sécurisée. Vous gardez le contrôle total sur qui peut voir les informations de votre bébé.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
