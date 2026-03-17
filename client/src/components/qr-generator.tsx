'use client';

import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

interface QrGeneratorProps {
    sessionId: string;
}

export function QrGenerator({ sessionId }: QrGeneratorProps) {
    const [qrToken, setQrToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [timeLeft, setTimeLeft] = useState<number>(0);
    const { toast } = useToast();

    const fetchToken = async () => {
        setIsLoading(true);
        try {
            const data = await api.generateQrToken(sessionId);
            setQrToken(data.token);
            
            // Calculate time left in seconds
            const expires = new Date(data.expiresAt).getTime();
            const now = new Date().getTime();
            setTimeLeft(Math.floor((expires - now) / 1000));
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error generating QR Code',
                description: error.message || 'Please try again',
            });
            setQrToken(null);
        } finally {
            setIsLoading(false);
        }
    };

    // Timer countdown
    useEffect(() => {
        if (timeLeft <= 0) return;

        const timerId = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerId);
                    // fetchToken(); // Optional: Auto-refresh
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timerId);
    }, [timeLeft]);

    // Initial fetch
    useEffect(() => {
        if (sessionId) {
            fetchToken();
        }
    }, [sessionId]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    return (
        <div className="flex flex-col items-center justify-center space-y-6 py-4">
            {isLoading && !qrToken ? (
                <div className="flex flex-col items-center p-8 space-y-4 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p>Generating secure QR Code...</p>
                </div>
            ) : qrToken && timeLeft > 0 ? (
                <>
                    <div className="bg-white p-4 rounded-xl shadow-sm border">
                        <QRCodeSVG 
                            value={qrToken} 
                            size={250}
                            level="H"
                            includeMargin={false}
                        />
                    </div>
                    <div className="text-center space-y-2">
                        <p className="text-sm font-medium text-foreground">
                            Students must scan this code using their portal.
                        </p>
                        <p className={`text-sm font-bold ${timeLeft < 60 ? 'text-destructive' : 'text-muted-foreground'}`}>
                            Expires in: {formatTime(timeLeft)}
                        </p>
                    </div>
                </>
            ) : (
                <div className="text-center space-y-4 p-4 text-muted-foreground">
                    <p>This QR Code has expired.</p>
                </div>
            )}
            
            <Button 
                onClick={fetchToken} 
                disabled={isLoading}
                variant={timeLeft <= 0 ? "default" : "outline"}
                className="w-full max-w-[250px]"
            >
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                {timeLeft <= 0 ? "Generate New Code" : "Refresh Code"}
            </Button>
        </div>
    );
}
