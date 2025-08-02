

import { redirect } from 'next/navigation';

export default function EditICUsPage() {
  // This page is no longer used directly. Redirect to the main page.
  // The functionality is now in a dialog.
  redirect('/icus');
}
