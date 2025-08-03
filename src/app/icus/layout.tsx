
import Header from '@/components/header';

export default function ICULayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col h-screen">
           <Header />
            <main className="flex-1 overflow-y-auto">
                {children}
            </main>
        </div>
    )
}
