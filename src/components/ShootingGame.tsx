import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface Target {
  id: number;
  x: number;
  y: number;
}

interface GameStats {
  score: number;
  misses: number;
  shots: number;
  accuracy: number;
}

const ShootingGame = () => {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(60);
  const [targets, setTargets] = useState<Target[]>([]);
  const [stats, setStats] = useState<GameStats>({ score: 0, misses: 0, shots: 0, accuracy: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const targetIdRef = useRef(0);
  const shootSoundRef = useRef<HTMLAudioElement>(null);
  const hitSoundRef = useRef<HTMLAudioElement>(null);

  const generateRandomTargets = useCallback((existingTargets: Target[] = []) => {
    if (!gameAreaRef.current) return [];
    
    const gameArea = gameAreaRef.current;
    const rect = gameArea.getBoundingClientRect();
    const targetSize = 60; // Size of each target
    const margin = 50; // Margin from edges
    const minDistance = targetSize + 20; // Minimum distance between targets
    
    const newTargets: Target[] = [...existingTargets];
    const maxAttempts = 50; // Prevent infinite loops
    
    while (newTargets.length < 3) {
      let attempts = 0;
      let validPosition = false;
      let x, y;
      
      while (!validPosition && attempts < maxAttempts) {
        x = Math.random() * (rect.width - targetSize - 2 * margin) + margin;
        y = Math.random() * (rect.height - targetSize - 2 * margin) + margin;
        
        // Check if this position overlaps with existing targets
        validPosition = newTargets.every(target => {
          const distance = Math.sqrt(Math.pow(x! - target.x, 2) + Math.pow(y! - target.y, 2));
          return distance >= minDistance;
        });
        
        attempts++;
      }
      
      if (validPosition && x !== undefined && y !== undefined) {
        newTargets.push({
          id: targetIdRef.current++,
          x,
          y
        });
      } else {
        // If we can't find a valid position, break to avoid infinite loop
        break;
      }
    }
    
    return newTargets;
  }, []);

  const startGame = () => {
    setGameState('playing');
    setTimeLeft(60);
    setStats({ score: 0, misses: 0, shots: 0, accuracy: 0 });
    setTargets(generateRandomTargets());
  };

  const endGame = () => {
    setGameState('finished');
    setTargets([]);
  };

  const resetGame = () => {
    setGameState('idle');
    setTimeLeft(60);
    setStats({ score: 0, misses: 0, shots: 0, accuracy: 0 });
    setTargets([]);
  };

  const playShootSound = () => {
    if (shootSoundRef.current) {
      shootSoundRef.current.currentTime = 0;
      shootSoundRef.current.play().catch(() => {});
    }
  };

  const playHitSound = () => {
    if (hitSoundRef.current) {
      hitSoundRef.current.currentTime = 0;
      hitSoundRef.current.play().catch(() => {});
    }
  };

  const handleTargetHit = (targetId: number) => {
    if (gameState !== 'playing') return;

    playHitSound();
    
    setTargets(prev => {
      const remainingTargets = prev.filter(target => target.id !== targetId);
      // Immediately generate a new target to maintain exactly 3
      return generateRandomTargets(remainingTargets);
    });
    
    setStats(prev => {
      const newStats = {
        ...prev,
        score: prev.score + 1,
        shots: prev.shots + 1,
      };
      newStats.accuracy = (newStats.score / newStats.shots) * 100;
      return newStats;
    });
  };

  const handleMiss = (e: React.MouseEvent) => {
    if (gameState !== 'playing') return;
    if (e.target !== e.currentTarget) return; // Only count misses on game area, not targets

    playShootSound();
    
    setStats(prev => {
      const newStats = {
        ...prev,
        misses: prev.misses + 1,
        shots: prev.shots + 1,
      };
      newStats.accuracy = prev.shots > 0 ? (prev.score / newStats.shots) * 100 : 0;
      return newStats;
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!gameAreaRef.current) return;
    
    const rect = gameAreaRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  // Timer effect
  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);


  return (
    <div className="min-h-screen bg-game-bg p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-foreground mb-2">Target Frenzy</h1>
          <p className="text-muted-foreground">Shoot the red squares as fast as you can!</p>
        </div>

        {/* Game Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Card className="p-4 bg-game-ui border-border">
            <div className="text-center">
              <div className="text-2xl font-bold text-game-success">{stats.score}</div>
              <div className="text-sm text-muted-foreground">Score</div>
            </div>
          </Card>
          <Card className="p-4 bg-game-ui border-border">
            <div className="text-center">
              <div className="text-2xl font-bold text-destructive">{stats.misses}</div>
              <div className="text-sm text-muted-foreground">Misses</div>
            </div>
          </Card>
          <Card className="p-4 bg-game-ui border-border">
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary">{stats.shots}</div>
              <div className="text-sm text-muted-foreground">Total Shots</div>
            </div>
          </Card>
          <Card className="p-4 bg-game-ui border-border">
            <div className="text-center">
              <div className="text-2xl font-bold text-accent">{stats.accuracy.toFixed(1)}%</div>
              <div className="text-sm text-muted-foreground">Accuracy</div>
            </div>
          </Card>
          <Card className="p-4 bg-game-ui border-border">
            <div className="text-center">
              <div className="text-2xl font-bold text-game-warning">{timeLeft}s</div>
              <div className="text-sm text-muted-foreground">Time Left</div>
            </div>
          </Card>
        </div>

        {/* Game Area */}
        <div className="relative">
          <div
            ref={gameAreaRef}
            className="w-full h-[500px] bg-background border-2 border-border rounded-lg relative overflow-hidden cursor-none"
            onMouseMove={handleMouseMove}
            onClick={handleMiss}
            style={{ cursor: gameState === 'playing' ? 'none' : 'default' }}
          >
            {/* Crosshair */}
            {gameState === 'playing' && (
              <div
                className="absolute pointer-events-none z-10"
                style={{
                  left: mousePos.x - 15,
                  top: mousePos.y - 15,
                  width: 30,
                  height: 30,
                }}
              >
                <div className="w-full h-full relative">
                  <div className="absolute top-1/2 left-0 w-full h-0.5 bg-game-crosshair transform -translate-y-1/2"></div>
                  <div className="absolute left-1/2 top-0 w-0.5 h-full bg-game-crosshair transform -translate-x-1/2"></div>
                  <div className="absolute top-1/2 left-1/2 w-3 h-3 border-2 border-game-crosshair rounded-full transform -translate-x-1/2 -translate-y-1/2"></div>
                </div>
              </div>
            )}

            {/* Targets */}
            {targets.map((target) => (
              <div
                key={target.id}
                className="absolute w-15 h-15 bg-game-target hover:bg-destructive border-2 border-destructive-foreground rounded-lg cursor-pointer transition-all duration-150 hover:scale-110 shadow-lg animate-pulse"
                style={{
                  left: target.x,
                  top: target.y,
                  width: 60,
                  height: 60,
                  boxShadow: 'var(--glow-target)',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTargetHit(target.id);
                }}
              />
            ))}

            {/* Game State Messages */}
            {gameState === 'idle' && (
              <div className="absolute inset-0 flex items-center justify-center bg-game-bg/80">
                <div className="text-center">
                  <h2 className="text-3xl font-bold text-foreground mb-4">Ready to Play?</h2>
                  <p className="text-muted-foreground mb-6">Click the targets as fast as you can!</p>
                  <Button onClick={startGame} size="lg" className="bg-primary hover:bg-primary/90">
                    Start Game
                  </Button>
                </div>
              </div>
            )}

            {gameState === 'finished' && (
              <div className="absolute inset-0 flex items-center justify-center bg-game-bg/90">
                <Card className="p-8 bg-game-ui border-border max-w-md w-full mx-4">
                  <div className="text-center">
                    <h2 className="text-3xl font-bold text-foreground mb-4">Game Over!</h2>
                    <div className="space-y-2 mb-6">
                      <div className="text-lg">Final Score: <span className="font-bold text-game-success">{stats.score}</span></div>
                      <div className="text-lg">Accuracy: <span className="font-bold text-accent">{stats.accuracy.toFixed(1)}%</span></div>
                      <div className="text-lg">Total Shots: <span className="font-bold text-secondary">{stats.shots}</span></div>
                    </div>
                    <div className="flex gap-4 justify-center">
                      <Button onClick={startGame} className="bg-primary hover:bg-primary/90">
                        Play Again
                      </Button>
                      <Button onClick={resetGame} variant="outline">
                        Main Menu
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <Card className="mt-6 p-4 bg-game-ui border-border">
          <h3 className="font-bold text-foreground mb-2">How to Play:</h3>
          <ul className="text-muted-foreground space-y-1">
            <li>• Move your mouse to aim the crosshair</li>
            <li>• Left-click on the red squares to shoot them</li>
            <li>• New targets will appear after you hit the current ones</li>
            <li>• You have 1 minute to get the highest score possible</li>
            <li>• Try to maintain high accuracy for better performance!</li>
          </ul>
        </Card>
      </div>
      
      {/* Audio elements */}
      <audio 
        ref={shootSoundRef} 
        preload="auto"
        src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+Daqy8OIHzU9taFMQgXZOLKs1wQD2SJ2+DhnyQOIVjK7L2RPwwNUqbksnLSCzaYLLKJR0wWWmFYPQASW0j8WOOKpwKCvCVrHrCbFGfSRVAgBjJzaULTAqGMYfqbW18eUf1EK3jJK6sEkb7Jci2GOKH6aRGwx8FQdKZO9zE0c1R8xHYaFYkr4j7KG5g0WQLVKz4gKgdm4yvNhv9nRaJFLXvHqGgfvlb8J7Zh7b8hgGx1YV9O5/sTNkkA4h+qF+kB9vgX0pLCYnj8PDL4qwGaNwMKyAjRhPF0"
      />
      <audio 
        ref={hitSoundRef} 
        preload="auto"
        src="data:audio/wav;base64,UklGRhICAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YeMBAAC4uLi4uLi4QEBAuLi4uLi4uLhAQEBAQEBAuLi4uLi4uLi4QEBAuLi4uLi4uLi4QEBAQEBAQEBA"
      />
    </div>
  );
};

export default ShootingGame;