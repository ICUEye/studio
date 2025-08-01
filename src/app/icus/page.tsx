
import { getICUs } from '@/lib/actions';
import { ICUDashboard } from './_components/icu-dashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function ICUsPage() {
  const icus = await getICUs();

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        
        {icus.length > 0 ? (
          <ICUDashboard icus={icus} />
        ) : (
          <Card>
            <CardHeader>
                <CardTitle>No ICUs Available</CardTitle>
                <CardDescription>
                    There are no ICUs configured in the system. Please go to the management page to add one.
                </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </div>
  );
}
