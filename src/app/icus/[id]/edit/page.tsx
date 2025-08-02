
import { getICUById } from '@/lib/actions';
import { notFound } from 'next/navigation';
import { HallsBedsManagementDialog } from '../_components/halls-beds-management-dialog';

export const dynamic = 'force-dynamic';

export default async function ICUManagerPage({ params }: { params: { id: string } }) {
  const icu = await getICUById(params.id);

  if (!icu) {
    notFound();
  }

  // The functionality is now within a dialog, so we redirect back to the main ICU page.
  // The page file is kept to avoid breaking navigation, but it won't be directly viewed.
  // Consider replacing with a more robust management UI if needed.
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold">ICU Manager for {icu.name}</h1>
      <p>This page is under construction. Please use the "Edit Halls &amp; Beds" dialog on the ICU page.</p>
    </div>
  );
}
