import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AlertCircle, Lock } from 'lucide-react';

const DEMO_CODE = 'DTS2026';

export default function CodeLogin({ onLoginSuccess }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (code.trim() === DEMO_CODE) {
      // Store demo auth in localStorage
      localStorage.setItem('dts_demo_auth', JSON.stringify({
        authenticated: true,
        timestamp: new Date().toISOString()
      }));
      onLoginSuccess();
    } else {
      setError('Invalid access code. Please try again.');
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              <Lock className="w-6 h-6 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Defense Travel System</CardTitle>
          <CardDescription>Enter your access code to continue</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="code" className="text-sm font-medium">
                Access Code
              </label>
              <Input
                id="code"
                type="password"
                placeholder="Enter access code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError('');
                }}
                disabled={isLoading}
                className="text-center tracking-widest"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                <p className="text-xs text-destructive">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading || !code.trim()}
              className="w-full"
            >
              {isLoading ? 'Authenticating...' : 'Login'}
            </Button>

            <p className="text-xs text-muted-foreground text-center mt-4">
              Controlled Unclassified Information (CUI) <br />
              Access restricted to authorized personnel only
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}