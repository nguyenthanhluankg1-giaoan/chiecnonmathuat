
import React, { useState, useEffect, useRef } from 'react';
import { Question, QuestionType } from '../types';
import { Check, X as CloseX, Star, Timer } from 'lucide-react';

interface QuestionModalProps {
  question: Question;
  studentName: string;
  onFinish: (isCorrect: boolean) => void;
  timeLimit?: number;
  customSuccessSound?: string | null;
  customFailSound?: string | null;
}

// Link mặc định dự phòng
const DEFAULT_SUCCESS_SOUND = "https://docs.google.com/uc?export=download&id=1kKxTCh7QXf12XKnfMa0oFvOv2QnROXmn";
const DEFAULT_FAIL_SOUND = "https://docs.google.com/uc?export=download&id=1tqyF632E2Z67hhAC19fCQB_DX-tqJYEo";

const ConfettiEffect = () => {
  const colors = ['#fde047', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#f97316'];
  return (
    <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden">
      {[...Array(60)].map((_, i) => (
        <div
          key={i}
          className="absolute w-3 h-3 rounded-sm animate-confetti"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-5%`,
            backgroundColor: colors[Math.floor(Math.random() * colors.length)],
            animationDelay: `${Math.random() * 2}s`,
            animationDuration: `${1.5 + Math.random() * 2}s`,
            transform: `rotate(${Math.random() * 360}deg)`
          }}
        />
      ))}
    </div>
  );
};

export const QuestionModal: React.FC<QuestionModalProps> = ({ 
  question, 
  studentName, 
  onFinish,
  timeLimit = 15,
  customSuccessSound,
  customFailSound
}) => {
  const [userAnswer, setUserAnswer] = useState<any>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [timerActive, setTimerActive] = useState(true);

  const [orderedItems, setOrderedItems] = useState<string[]>([]);
  const [matchedLeft, setMatchedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<{left: string, right: string}[]>([]);
  const [filledBlanks, setFilledBlanks] = useState<string[]>([]);
  const [activeBlankIndex, setActiveBlankIndex] = useState<number>(0);

  useEffect(() => {
    if (question.type === QuestionType.ORDERING) {
      setOrderedItems([]);
    } else if (question.type === QuestionType.DRAG_DROP) {
      setFilledBlanks(new Array((question.template?.match(/\[BLANK\]/g) || []).length).fill(""));
    }
  }, [question]);

  useEffect(() => {
    if (!timerActive || showResult) return;
    if (timeLeft <= 0) {
      handleTimeout();
      return;
    }
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, timerActive, showResult]);

  const playSound = (isSuccess: boolean) => {
    try {
      const url = isSuccess 
        ? (customSuccessSound || DEFAULT_SUCCESS_SOUND) 
        : (customFailSound || DEFAULT_FAIL_SOUND);
      
      const audio = new Audio(url);
      audio.volume = 0.7;
      audio.play().catch(err => console.warn("Audio play blocked:", err));
    } catch (error) {
      console.error("Audio error:", error);
    }
  };

  const handleTimeout = () => {
    setTimerActive(false);
    setIsCorrect(false);
    playSound(false);
    setShowResult(true);
    setTimeout(() => onFinish(false), 2500);
  };

  const checkResult = () => {
    setTimerActive(false);
    let correct = false;
    if (question.type === QuestionType.MULTIPLE_CHOICE) {
      correct = userAnswer === question.correctAnswer;
    } else if (question.type === QuestionType.ORDERING) {
      correct = JSON.stringify(orderedItems) === JSON.stringify(question.correctOrder);
    } else if (question.type === QuestionType.MATCHING) {
      correct = pairs.length === question.matchingPairs?.length && 
                pairs.every(p => question.matchingPairs?.some(mp => mp.left === p.left && mp.right === p.right));
    } else if (question.type === QuestionType.DRAG_DROP) {
      correct = JSON.stringify(filledBlanks) === JSON.stringify(question.blanks);
    } else if (question.type === QuestionType.OPEN_ENDED) {
      correct = true;
    }
    
    setIsCorrect(correct);
    playSound(correct);
    setShowResult(true);
    setTimeout(() => onFinish(correct), 3500);
  };

  const handleMCQSelect = (idx: number) => {
    if (showResult) return;
    setTimerActive(false);
    setUserAnswer(idx);
    const correct = idx === question.correctAnswer;
    setIsCorrect(correct);
    playSound(correct);
    setShowResult(true);
    setTimeout(() => onFinish(correct), 3000);
  };

  const renderMultipleChoice = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {question.options?.map((opt, i) => (
        <button
          key={i}
          disabled={showResult}
          onClick={() => handleMCQSelect(i)}
          className={`p-6 text-xl rounded-2xl border-4 transition-all ${
            showResult ? (i === question.correctAnswer ? 'bg-green-500 text-white border-green-600 scale-105 z-10' : (userAnswer === i ? 'bg-red-500 text-white border-red-600' : 'opacity-50')) : 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-900 hover:scale-[1.02] active:scale-95'
          } font-bold text-left shadow-sm`}
        >
          {String.fromCharCode(65 + i)}. {opt}
        </button>
      ))}
    </div>
  );

  const renderOrdering = () => {
    const remaining = question.items?.filter(it => !orderedItems.includes(it)) || [];
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap gap-3 p-4 bg-blue-50 rounded-2xl min-h-[80px] border-2 border-dashed border-blue-200">
          {orderedItems.map((it, i) => (
            <button key={i} onClick={() => setOrderedItems(prev => prev.filter(x => x !== it))} className="bg-yellow-400 text-blue-900 px-4 py-2 rounded-xl font-bold shadow-sm animate-fade-in">
              {it}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          {remaining.map((it, i) => (
            <button key={i} onClick={() => setOrderedItems(prev => [...prev, it])} className="bg-blue-100 hover:bg-blue-200 text-blue-900 px-4 py-2 rounded-xl font-bold border-2 border-blue-300 transition-transform active:scale-90">
              {it}
            </button>
          ))}
        </div>
        {!showResult && <button onClick={checkResult} className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg active:translate-y-1">Xác nhận</button>}
      </div>
    );
  };

  const renderMatching = () => {
    const lefts = question.matchingPairs?.map(p => p.left) || [];
    const rights = question.matchingPairs?.map(p => p.right) || [];
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-8">
          <div className="space-y-3">
            {lefts.map((l, i) => (
              <button 
                key={i} 
                onClick={() => setMatchedLeft(l)}
                className={`w-full p-3 rounded-xl border-2 font-bold transition-all ${matchedLeft === l ? 'border-yellow-400 bg-yellow-50 text-blue-900 scale-105 ring-2 ring-yellow-200' : pairs.some(p => p.left === l) ? 'bg-gray-100 text-gray-400 border-gray-200' : 'bg-white border-blue-200 text-blue-800'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {rights.map((r, i) => (
              <button 
                key={i} 
                onClick={() => { if(matchedLeft) { setPairs(prev => [...prev.filter(p => p.left !== matchedLeft), {left: matchedLeft, right: r}]); setMatchedLeft(null); } }}
                className={`w-full p-3 rounded-xl border-2 font-bold transition-all ${pairs.some(p => p.right === r) ? 'bg-gray-100 text-gray-400 border-gray-200' : 'bg-white border-blue-200 text-blue-800 hover:border-yellow-400'}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="bg-blue-50 p-4 rounded-xl text-sm italic text-blue-900 border border-blue-100">
          Đã nối: {pairs.length > 0 ? pairs.map(p => `${p.left}-${p.right}`).join(', ') : 'Chưa có cặp nào...'}
        </div>
        {!showResult && <button onClick={checkResult} className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg active:translate-y-1">Kiểm tra</button>}
      </div>
    );
  };

  const renderDragDrop = () => {
    const parts = question.template?.split('[BLANK]') || [];
    return (
      <div className="space-y-8">
        <div className="text-2xl leading-relaxed text-center font-bold bg-blue-50 p-6 rounded-3xl text-blue-900 border border-blue-100 shadow-inner">
          {parts.map((p, i) => (
            <React.Fragment key={i}>
              {p}
              {i < parts.length - 1 && (
                <span 
                  onClick={() => setActiveBlankIndex(i)}
                  className={`inline-block min-w-[120px] mx-2 border-b-4 px-2 cursor-pointer transition-all ${activeBlankIndex === i ? 'border-yellow-400 bg-yellow-100 ring-2 ring-yellow-200' : 'border-blue-300 bg-white'} ${filledBlanks[i] ? 'text-red-600' : 'text-transparent'}`}
                >
                  {filledBlanks[i] || "_____"}
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          {question.bank?.map((word, i) => (
            <button 
              key={i} 
              onClick={() => {
                const newBlanks = [...filledBlanks];
                newBlanks[activeBlankIndex] = word;
                setFilledBlanks(newBlanks);
                if (activeBlankIndex < filledBlanks.length - 1) setActiveBlankIndex(activeBlankIndex + 1);
              }}
              className="bg-white border-2 border-blue-200 hover:border-blue-400 text-blue-800 px-4 py-2 rounded-xl font-bold transition-all shadow-sm active:scale-90"
            >
              {word}
            </button>
          ))}
        </div>
        {!showResult && <button onClick={checkResult} className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg active:translate-y-1">Xong!</button>}
      </div>
    );
  };

  const renderOpenEnded = () => (
    <div className="flex flex-col items-center gap-8 py-4">
      <div className="w-full p-8 bg-blue-50 rounded-3xl border-2 border-blue-100 shadow-inner flex flex-col items-center text-center">
        <Star className="w-12 h-12 text-yellow-400 mb-4 animate-pulse" />
        <p className="text-xl text-blue-800 font-medium italic">
          Hãy lắng nghe câu trả lời của <span className="font-bold text-red-600">{studentName}</span> trước khi nhấn nút hoàn thành nhé!
        </p>
      </div>
      {!showResult && (
        <button 
          onClick={checkResult} 
          className="w-full py-6 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl font-black text-2xl shadow-[0_10px_0_rgb(21,128,61)] active:translate-y-2 active:shadow-none transition-all flex items-center justify-center gap-4"
        >
          <Check className="w-8 h-8" /> ĐÃ TRẢ LỜI XONG
        </button>
      )}
    </div>
  );

  return (
    <>
      {showResult && isCorrect && <ConfettiEffect />}
      
      <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 animate-fade-in backdrop-blur-sm">
        <div className="bg-white rounded-3xl p-8 max-w-3xl w-full shadow-[0_0_100px_rgba(255,255,255,0.1)] border-8 border-yellow-400 relative overflow-hidden">
          
          <div className="absolute top-0 left-0 w-full h-3 bg-gray-100">
             <div 
              className={`h-full transition-all duration-1000 linear ${timeLeft <= 3 ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'bg-blue-500'}`}
              style={{ width: `${(timeLeft / timeLimit) * 100}%` }}
             ></div>
          </div>

          <div className="flex justify-between items-center mb-6 mt-2">
            <div className="flex items-center gap-2 px-4 py-1.5 bg-blue-50 text-blue-700 rounded-full border border-blue-100 font-bold text-sm">
              <Timer className={`w-4 h-4 ${timeLeft <= 3 ? 'animate-ping text-red-500' : ''}`} />
              {timeLeft}s
            </div>
            <h2 className="text-xl font-bold text-center text-blue-900 uppercase tracking-wider">
              Lượt của: <span className="text-red-600 underline decoration-red-600 decoration-2 underline-offset-4">{studentName}</span>
            </h2>
            <div className="w-16"></div>
          </div>
          
          <p className="text-3xl font-black text-blue-900 mb-10 text-center leading-tight drop-shadow-sm">
            {question.text}
          </p>

          <div className="mt-4">
            {question.type === QuestionType.MULTIPLE_CHOICE && renderMultipleChoice()}
            {question.type === QuestionType.ORDERING && renderOrdering()}
            {question.type === QuestionType.MATCHING && renderMatching()}
            {question.type === QuestionType.DRAG_DROP && renderDragDrop()}
            {question.type === QuestionType.OPEN_ENDED && renderOpenEnded()}
          </div>

          {showResult && (
            <div className="absolute inset-0 bg-white/95 rounded-2xl flex flex-col items-center justify-center z-20 animate-fade-in">
               {isCorrect ? (
                 <>
                   <div className="w-40 h-40 bg-green-100 rounded-full flex items-center justify-center mb-6 animate-bounce shadow-[0_0_40px_rgba(34,197,94,0.3)] border-4 border-green-500">
                     <Check className="w-24 h-24 text-green-600" />
                   </div>
                   <h3 className="text-6xl font-black text-green-600 drop-shadow-lg text-center animate-pulse">
                     CHÍNH XÁC!<br/>XUẤT SẮC QUÁ
                   </h3>
                   <p className="mt-6 text-xl text-blue-900 font-black tracking-widest uppercase">✨ +10 ĐIỂM MA THUẬT ✨</p>
                 </>
               ) : (
                 <>
                   <div className="w-32 h-32 bg-red-100 rounded-full flex items-center justify-center mb-6 shadow-lg border-4 border-red-500">
                     <CloseX className="w-20 h-20 text-red-600" />
                   </div>
                   <h3 className="text-5xl font-black text-red-600 drop-shadow-sm text-center">
                    {timeLeft <= 0 ? "HẾT GIỜ RỒI!" : "TIẾC QUÁ!"}
                   </h3>
                   <p className="mt-4 text-gray-500 font-bold">Đừng buồn, hãy cố gắng ở lượt sau nhé!</p>
                 </>
               )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
