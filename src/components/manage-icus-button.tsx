

'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function ManageICUsButton() {
    const router = useRouter();

    const handleClick = () => {
        router.push('/login');
    }

    return (
        <Button variant="outline" onClick={handleClick}>Manage ICUs</Button>
    );
}
