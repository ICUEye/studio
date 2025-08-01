import { getICUs } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function ICUsPage() {
  const icus = await getICUs();

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <h2 className="text-3xl font-bold tracking-tight mb-8 text-center font-headline">Available ICUs</h2>
      {icus.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {icus.map((icu) => (
            <Card key={icu.id} className="flex flex-col transform hover:scale-105 transition-transform duration-300 ease-in-out shadow-lg hover:shadow-2xl rounded-lg overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-card">
                <CardTitle className="text-lg font-medium font-headline">{icu.name}</CardTitle>
                <Eye className="h-6 w-6 text-primary" />
              </CardHeader>
              <CardContent className="flex-grow flex flex-col justify-between p-4">
                <p className="text-sm text-muted-foreground mb-4">Click below to access this ICU unit.</p>
                <Button asChild className="w-full mt-auto bg-primary hover:bg-primary/90">
                  <Link href={`/icus/${icu.id}`}>Enter ICU</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-card rounded-lg shadow-md">
          <h3 className="text-xl font-semibold">No ICUs Found</h3>
          <p className="text-muted-foreground text-md mt-2">Get started by adding your first ICU.</p>
          <Button asChild className="mt-6">
            <Link href="/icus/edit">Add an ICU</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
