import { redirect } from 'next/navigation';

export default function Home() {
  redirect('/icus');
  return null;
}
