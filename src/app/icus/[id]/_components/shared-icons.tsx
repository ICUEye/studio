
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

export const VentilatorIcon = ({ className }: { className?: string }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 256 256"
        fill="currentColor"
        className={className}
    >
        <path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H80v8a8,8,0,0,0,16,0v-8h64v8a8,8,0,0,0,16,0v-8h32a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,16v88H48V48ZM48,208V152H208v56Z" opacity="0.2" />
        <path d="M208,24H48A24,24,0,0,0,24,48V208a24,24,0,0,0,24,24H80v8a8,8,0,0,0,16,0v-8h64v8a8,8,0,0,0,16,0v-8h32a24,24,0,0,0,24-24V48A24,24,0,0,0,208,24Zm8,184a8,8,0,0,1-8,8H176v-8a8,8,0,0,0-16,0v8H96v-8a8,8,0,0,0-16,0v8H48a8,8,0,0,1-8-8V152a8,8,0,0,0-8-8,8,8,0,0,0,8,8v40H208V152a8,8,0,0,0,8-8,8,8,0,0,0-8-8H48a8,8,0,0,0-8,8,8,8,0,0,0,8,8h0v-8H208v8h0a8,8,0,0,0,8,8,8,8,0,0,0-8-8H48v-8H208Zm0-96H40V48a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8Z" />
        <path d="M64,64H192v48H64Zm16,16H176v16H80Z" />
    </svg>
);
