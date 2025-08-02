
import { Droplet, Syringe } from 'lucide-react';

export const NoAnticoagulantIcon = () => (
    <div className="relative">
        <Droplet className="h-5 w-5" />
        <div className="absolute inset-0 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-destructive-foreground">
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        </div>
    </div>
);

export const NoVasopressorsIcon = () => (
    <div className="relative">
        <Syringe className="h-5 w-5" />
        <div className="absolute inset-0 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-destructive-foreground">
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        </div>
    </div>
);
