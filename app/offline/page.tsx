export default function Offline() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 w-full max-w-5xl items-center justify-between text-center">
        <h1 className="text-4xl font-bold mb-8">
          Vous êtes hors ligne
        </h1>
        <p className="text-muted-foreground mb-4">
          Baby Amalia fonctionne en mode hors ligne.
        </p>
        <p className="text-sm text-muted-foreground">
          Vos données seront synchronisées une fois la connexion rétablie.
        </p>
      </div>
    </main>
  );
}
