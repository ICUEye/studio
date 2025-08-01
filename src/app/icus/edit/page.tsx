import { getICUs } from '@/lib/actions';
import { ICUList } from './_components/icu-list';
import { AddICUForm } from './_components/add-icu-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function EditICUsPage() {
  const icus = await getICUs();

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex-1">
            <h2 className="text-3xl font-bold tracking-tight mb-2 font-headline">Manage ICUs</h2>
            <p className="text-muted-foreground">Add, update, or remove ICUs from the system.</p>
          </div>
          <Button asChild>
            <Link href="/icus">
                <X className="mr-2 h-4 w-4" />
                Close
            </Link>
          </Button>
        </div>
        
        <div className="space-y-12">
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Add New ICU</CardTitle>
                </CardHeader>
                <CardContent>
                    <AddICUForm />
                </CardContent>
            </Card>
            
             <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Existing ICUs</CardTitle>
                </CardHeader>
                <CardContent>
                    <ICUList icus={icus} />
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
