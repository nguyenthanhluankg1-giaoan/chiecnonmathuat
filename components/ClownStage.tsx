
import React, { useEffect, useState } from 'react';
import { GameState } from '../types';

interface ClownStageProps {
  gameState: GameState;
  tapCount: number;
  studentName?: string;
}

export const ClownStage: React.FC<ClownStageProps> = ({ gameState, tapCount, studentName }) => {
  const [showMagicEffect, setShowMagicEffect] = useState(false);
  
  const stageBackgroundUrl = `https://lh3.googleusercontent.com/d/1lAfAbEf-tqrHZzugZhiXAAl6-mN0AQUu`;
  const clownImageUrl = `https://lh3.googleusercontent.com/d/1LUmlTud1xQiU8AwZS2WjD-1oKJ54xBTi`;

  useEffect(() => {
    if (gameState === GameState.STUDENT_REVEALED || gameState === GameState.QUESTIONING) {
      setShowMagicEffect(true);
    } else if (gameState === GameState.IDLE) {
      setShowMagicEffect(false);
    }
  }, [gameState]);

  return (
    <div 
      className="relative w-full aspect-video max-h-[60vh] flex items-center justify-center overflow-visible mt-2 rounded-3xl border-4 border-white/20 shadow-2xl transition-all duration-700"
      style={{ 
        backgroundImage: `url(${stageBackgroundUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="absolute inset-0 bg-black/10 rounded-[22px] pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[75%] h-[75%] bg-blue-400/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="relative w-full h-full flex flex-col items-center justify-end z-10 overflow-visible">
        
        {/* CHÚ BỒ CÂU VÀ TÊN HỌC SINH XUẤT HIỆN TRÊN NÓN */}
        {(gameState === GameState.STUDENT_REVEALED || gameState === GameState.QUESTIONING) && studentName && (
          <div className="absolute bottom-[18%] left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center">
             <div className="animate-pigeon flex flex-col items-center">
                
                {/* CHÚ BỒ CÂU TRẮNG */}
                <div className="mb-2 relative">
                  <svg 
                    viewBox="0 0 24 24" 
                    fill="white" 
                    className="w-20 h-20 drop-shadow-[0_5px_15px_rgba(255,255,255,0.8)]"
                  >
                    <path 
                      className="animate-flap origin-center"
                      d="M21,11C21,11 17,7 12,7C7,7 3,11 3,11L2,10L3,9C3,9 7,4 12,4C17,4 21,9 21,9L22,10L21,11M12,12C10.9,12 10,11.1 10,10C10,8.9 10.9,8 12,8C13.1,8 14,8.9 14,10C14,11.1 13.1,12 12,12Z" 
                    />
                    <path d="M12,14L9,21L12,19L15,21L12,14Z" />
                  </svg>
                  {/* Hiệu ứng hào quang cho chim */}
                  <div className="absolute inset-0 bg-white/20 blur-xl rounded-full -z-10 animate-pulse"></div>
                </div>

                {/* BẢNG TÊN */}
                <div className="bg-white/95 px-10 py-4 rounded-3xl border-4 border-yellow-400 shadow-[0_0_40px_rgba(253,224,71,0.9)] flex flex-col items-center min-w-[280px]">
                  <span className="text-blue-900 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Ngôi sao may mắn</span>
                  <span className="text-5xl font-black text-red-600 drop-shadow-md">{studentName}</span>
                </div>
                
                {/* DÂY RỜI (MAGIC STRING) */}
                <div className="w-1 h-16 bg-gradient-to-t from-transparent via-yellow-400/60 to-white blur-sm -mt-1"></div>
             </div>
          </div>
        )}

        <div className="relative h-[90%] w-auto flex flex-col items-center justify-end animate-fade-in transition-transform duration-500">
          
          {/* GẬY MA THUẬT */}
          {(gameState === GameState.WAND_TAPPING || gameState === GameState.STUDENT_REVEALED) && (
            <div 
              key={tapCount}
              className={`absolute right-[-10%] top-[10%] origin-bottom transition-all duration-300 z-50 ${tapCount > 0 ? 'animate-tap' : ''}`}
              style={{ 
                transform: tapCount === 0 ? 'rotate(20deg) scale(1.1)' : 'scale(1.1)'
              }}
            >
              <div className="relative">
                <div className="w-3.5 h-56 bg-gradient-to-b from-gray-700 via-gray-900 to-black rounded-full shadow-2xl border-x border-gray-500/30">
                  <div className="absolute top-0 w-full h-12 bg-gradient-to-b from-white to-gray-200 rounded-t-full"></div>
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-12 h-12 bg-yellow-300/40 blur-xl animate-pulse"></div>
                  <div className="absolute -top-10 -left-8 w-20 h-20 text-yellow-300 drop-shadow-[0_0_35px_rgba(253,224,71,1)] animate-pulse">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.27 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          <img 
            src={clownImageUrl} 
            alt="Magic Clown" 
            className="h-full w-auto object-contain drop-shadow-[0_15px_30px_rgba(0,0,0,0.5)] z-20"
            style={{ filter: 'brightness(1.05) contrast(1.05)' }}
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://cdn-icons-png.flaticon.com/512/3588/3588643.png';
            }}
          />

          {/* HIỆU ỨNG LẤP LÁNH KHI XUẤT HIỆN TỪ LÒNG NÓN */}
          {showMagicEffect && (
            <div className="absolute bottom-[10%] left-1/2 -translate-x-1/2 z-30 w-full flex flex-col items-center">
              <div className="relative">
                <div className="w-44 h-44 bg-white/20 rounded-full blur-3xl animate-pulse"></div>
                {[...Array(30)].map((_, i) => (
                  <div 
                    key={i} 
                    className="sparkle" 
                    style={{ 
                      top: `${Math.random() * 100}%`, 
                      left: `${(Math.random() - 0.5) * 300 + 50}%`, 
                      animationDelay: `${Math.random()}s`,
                      width: `${4 + Math.random() * 8}px`,
                      height: `${4 + Math.random() * 8}px`,
                      backgroundColor: i % 2 === 0 ? '#ffffff' : '#fde047',
                      boxShadow: '0 0 15px white'
                    }}
                  ></div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="absolute top-0 w-full h-full pointer-events-none overflow-hidden rounded-3xl">
        <div className="absolute -top-[10%] left-1/2 -translate-x-1/2 w-[110%] h-[130%] bg-gradient-radial from-white/10 via-transparent to-transparent opacity-30"></div>
      </div>
    </div>
  );
};
