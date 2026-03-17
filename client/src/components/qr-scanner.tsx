'use client';

import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { Loader2, Camera, CheckCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';

export function QrScanner({ onComplete }: { onComplete?: () => void }) {
    const { user } = useAuth();
    const [isScanning, setIsScanning] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const { toast } = useToast();
    const [scannerInstance, setScannerInstance] = useState<Html5Qrcode | null>(null);

    useEffect(() => {
        let scanner = new Html5Qrcode('qr-reader');
        setScannerInstance(scanner);

        const startScanning = async () => {
            try {
                await scanner.start(
                    { facingMode: 'environment' },
                    { fps: 10, qrbox: { width: 250, height: 250 } },
                    handleScan,
                    () => {} // silent ignore scan frame failures
                );
            } catch (err: any) {
                toast({
                    variant: 'destructive',
                    title: 'Camera Error',
                    description: err.message || 'Could not access camera',
                });
                setIsScanning(false);
            }
        };

        if (isScanning && !successMessage) {
            startScanning();
        }

        return () => {
            if (scanner.isScanning) {
                scanner.stop().catch(console.error);
            }
        };
    }, [isScanning, successMessage]);

    const handleScan = async (decodedText: string) => {
        if (isLoading || !isScanning || successMessage) return;
        
        // Stop scanning visually
        setIsScanning(false);
        if (scannerInstance && scannerInstance.isScanning) {
            scannerInstance.stop().catch(console.error);
        }

        setIsLoading(true);

        try {
            if (!user || (!user._id && !user.studentId)) throw new Error('User context missing');
            const actualStudentId = user._id || user.studentId;

            // Mark attendance
            const res = await api.markQrAttendance(decodedText, actualStudentId as string);
            
            setSuccessMessage(res.message || 'Attendance Marked Successfully!');
            toast({
                title: 'Success',
                description: 'You have been marked present!',
            });
            
            if (onComplete) {
                setTimeout(() => onComplete(), 2000);
            }
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'QR Code Error',
                description: error.message || 'Invalid or expired QR code',
            });
            // Allow retry
            setIsScanning(true);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center w-full max-w-sm mx-auto p-4 space-y-4">
            {successMessage ? (
                <div className="flex flex-col items-center justify-center p-8 space-y-4 text-center">
                    <CheckCircle className="w-16 h-16 text-green-500 animate-in zoom-in" />
                    <h3 className="text-xl font-semibold text-green-700">{successMessage}</h3>
                </div>
            ) : (
                <>
                    <div 
                        id="qr-reader" 
                        className="w-full overflow-hidden rounded-xl bg-black border-2 border-primary/20 aspect-square flex items-center justify-center"
                    >
                        {!isScanning && !isLoading && (
                            <div className="text-white/50 flex flex-col items-center">
                                <Camera className="w-8 h-8 mb-2" />
                                <span>Camera starting...</span>
                            </div>
                        )}
                    </div>
                </>
            )}

            {isLoading && (
                <div className="flex items-center text-primary font-medium">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying Attendance...
                </div>
            )}
            
            {(!isScanning && !isLoading && !successMessage) && (
                <Button onClick={() => setIsScanning(true)} variant="outline" className="w-full">
                    Try Again
                </Button>
            )}
        </div>
    );
}
