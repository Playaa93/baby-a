'use client';

import { useState } from 'react';
import { useSession } from '@/lib/auth/client';
import { useYjsSync } from '@/hooks/use-yjs-sync';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Baby as BabyIcon } from 'lucide-react';

interface AddBabyModalProps {
  onSuccess?: () => void;
}

export function AddBabyModal({ onSuccess }: AddBabyModalProps) {
  const { data: session } = useSession();
  const { addBaby } = useYjsSync();

  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('female');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!name || !birthDate) {
        setError('Veuillez remplir tous les champs requis');
        return;
      }

      if (!session?.user?.id) {
        setError('Utilisateur non connecté');
        return;
      }

      // Convert date to Unix timestamp
      const birthTimestamp = new Date(birthDate).getTime();

      // Add baby using Yjs
      addBaby({
        name,
        birthDate: birthTimestamp,
        gender,
        parentIds: [session.user.id],
      });

      // Success!
      console.log('[AddBabyModal] Baby added successfully');

      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      console.error('[AddBabyModal] Error adding baby:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de l\'ajout du bébé');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900 dark:to-blue-900">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-pink-100 dark:bg-pink-900">
            <BabyIcon className="h-8 w-8 text-pink-600 dark:text-pink-300" />
          </div>
          <CardTitle className="text-2xl">Créer un profil de bébé</CardTitle>
          <CardDescription>
            Commencez par enregistrer les informations de votre bébé
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Prénom du bébé *</Label>
              <Input
                id="name"
                type="text"
                placeholder="Amalia"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="birthDate">Date de naissance *</Label>
              <Input
                id="birthDate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                required
                disabled={loading}
                max={new Date().toISOString().split('T')[0]} // Can't be future date
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gender">Genre</Label>
              <Select
                value={gender}
                onValueChange={(value: 'male' | 'female' | 'other') => setGender(value)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner le genre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">Fille</SelectItem>
                  <SelectItem value="male">Garçon</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
              disabled={loading}
            >
              {loading ? 'Création...' : 'Créer le profil'}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              * Champs requis
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
