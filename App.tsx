
import React, { useState, useEffect, useRef } from 'react';
import { GameState, Question, Student, QuestionType } from './types';
import { DEFAULT_QUESTIONS, DEFAULT_STUDENTS, GOOGLE_SHEET_STUDENTS_URL, GOOGLE_DRIVE_FOLDER_URL } from './constants';
import { ClownStage } from './components/ClownStage';
import { QuestionModal } from './components/QuestionModal';
import { 
  Settings, Play, RefreshCw, X, HelpCircle, Sparkles, 
  Trash2, Users, FileText, PlusCircle, 
  Upload, Edit2, CheckCircle, Cloud, 
  Save, Database, Music, Volume2, Music2, Clock, RotateCcw,
  ThumbsUp, ThumbsDown, AlertTriangle
} from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('magic_hat_students');
    return saved ? JSON.parse(saved) : DEFAULT_STUDENTS;
  });
  const [questions, setQuestions] = useState<Question[]>(() => {
    const saved = localStorage.getItem('magic_hat_questions');
    return saved ? JSON.parse(saved) : DEFAULT_QUESTIONS;
  });
  
  const [usedStudentIds, setUsedStudentIds] = useState<number[]>(() => {
    const saved = localStorage.getItem('magic_hat_used_students');
    return saved ? JSON.parse(saved) : [];
  });
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('magic_hat_used_questions');
    return saved ? JSON.parse(saved) : [];
  });

  // Trạng thái âm thanh (Lưu dạng Base64)
  const [bgMusicUrl, setBgMusicUrl] = useState<string | null>(() => localStorage.getItem('magic_hat_bg_music'));
  const [successSoundUrl, setSuccessSoundUrl] = useState<string | null>(() => localStorage.getItem('magic_hat_success_sound'));
  const [failSoundUrl, setFailSoundUrl] = useState<string | null>(() => localStorage.getItem('magic_hat_fail_sound'));
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const [history, setHistory] = useState<{name: string, correct: boolean}[]>([]);
  const [bulkInput, setBulkInput] = useState('');
  const [activeTab, setActiveTab] = useState<'students' | 'questions' | 'cloud' | 'music'>('students');
  
  const [timeLimit, setTimeLimit] = useState<number>(() => {
    const saved = localStorage.getItem('magic_hat_time_limit');
    return saved ? parseInt(saved) : 15;
  });

  const [newQType, setNewQType] = useState<QuestionType>(QuestionType.MULTIPLE_CHOICE);
  const [newQText, setNewQText] = useState('');
  const [mcqOptions, setMcqOptions] = useState(['', '', '', '']);
  const [mcqCorrect, setMcqCorrect] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'local' | 'synced'>('local');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);
  const successInputRef = useRef<HTMLInputElement>(null);
  const failInputRef = useRef<HTMLInputElement>(null);

  // Lưu trữ dữ liệu vào LocalStorage
  useEffect(() => {
    localStorage.setItem('magic_hat_students', JSON.stringify(students));
    setSyncStatus('local');
  }, [students]);

  useEffect(() => {
    localStorage.setItem('magic_hat_questions', JSON.stringify(questions));
    setSyncStatus('local');
  }, [questions]);

  useEffect(() => {
    localStorage.setItem('magic_hat_used_students', JSON.stringify(usedStudentIds));
  }, [usedStudentIds]);

  useEffect(() => {
    localStorage.setItem('magic_hat_used_questions', JSON.stringify(usedQuestionIds));
  }, [usedQuestionIds]);

  useEffect(() => {
    localStorage.setItem('magic_hat_time_limit', timeLimit.toString());
  }, [timeLimit]);

  // Lưu âm thanh vào LocalStorage (thận trọng với giới hạn dung lượng 5MB)
  useEffect(() => {
    try {
      if (bgMusicUrl) localStorage.setItem('magic_hat_bg_music', bgMusicUrl);
      else localStorage.removeItem('magic_hat_bg_music');
    } catch (e) { console.warn("Dung lượng nhạc nền quá lớn để lưu trình duyệt"); }
  }, [bgMusicUrl]);

  useEffect(() => {
    try {
      if (successSoundUrl) localStorage.setItem('magic_hat_success_sound', successSoundUrl);
      else localStorage.removeItem('magic_hat_success_sound');
    } catch (e) { console.warn("Dung lượng âm thanh đúng quá lớn"); }
  }, [successSoundUrl]);

  useEffect(() => {
    try {
      if (failSoundUrl) localStorage.setItem('magic_hat_fail_sound', failSoundUrl);
      else localStorage.removeItem('magic_hat_fail_sound');
    } catch (e) { console.warn("Dung lượng âm thanh sai quá lớn"); }
  }, [failSoundUrl]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (gameState === GameState.WAND_TAPPING || gameState === GameState.STUDENT_REVEALED || gameState === GameState.RESULT) {
      audioRef.current.play().catch(e => console.log("Autoplay blocked"));
    } else if (gameState === GameState.QUESTIONING) {
      audioRef.current.pause();
    }
  }, [gameState]);

  // Chuyển đổi File sang Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleAudioUpload = async (event: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<string | null>>) => {
    const file = event.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      setter(base64);
    }
  };

  const startMagic = async () => {
    if (gameState !== GameState.IDLE) return;
    let availableStudents = students.filter(s => !usedStudentIds.includes(s.id));
    if (students.length === 0) {
      alert("Vui lòng thêm học sinh!");
      setGameState(GameState.SETTINGS);
      return;
    }
    if (availableStudents.length === 0) {
      if(confirm("Tất cả học sinh đã tham gia! Làm mới danh sách?")) {
        setUsedStudentIds([]);
        availableStudents = students;
      } else return;
    }
    let availableQuestions = questions.filter(q => !usedQuestionIds.includes(q.id));
    if (questions.length === 0) {
      alert("Vui lòng thêm câu hỏi!");
      setGameState(GameState.SETTINGS);
      setActiveTab('questions');
      return;
    }
    if (availableQuestions.length === 0) {
      if(confirm("Đã hết câu hỏi! Làm mới danh sách câu hỏi?")) {
        setUsedQuestionIds([]);
        availableQuestions = questions;
      } else return;
    }
    
    setGameState(GameState.WAND_TAPPING);
    setTapCount(0);
    setTimeout(() => setTapCount(1), 200);
    setTimeout(() => setTapCount(2), 800);
    setTimeout(() => setTapCount(3), 1400);

    setTimeout(() => {
      const student = availableStudents[Math.floor(Math.random() * availableStudents.length)];
      setSelectedStudent(student);
      setUsedStudentIds(prev => [...prev, student.id]);
      setGameState(GameState.STUDENT_REVEALED);
    }, 2000);

    setTimeout(() => {
      const randomQ = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
      setCurrentQuestion(randomQ);
      setUsedQuestionIds(prev => [...prev, randomQ.id]);
      setGameState(GameState.QUESTIONING);
    }, 5000);
  };

  const handleFinishQuestion = (isCorrect: boolean) => {
    setGameState(GameState.RESULT);
    setHistory(prev => [{ name: selectedStudent?.name || 'Em', correct: isCorrect }, ...prev].slice(0, 10));
  };

  const resetGame = () => {
    setGameState(GameState.IDLE);
    setTapCount(0);
    setSelectedStudent(null);
    setCurrentQuestion(null);
  };

  const startEdit = (q: Question) => {
    setEditingId(q.id);
    setNewQType(q.type);
    setNewQText(q.text);
    if (q.type === QuestionType.MULTIPLE_CHOICE && q.options) {
      setMcqOptions([...q.options]);
      setMcqCorrect(q.correctAnswer || 0);
    }
  };

  const handleSaveQuestion = () => {
    if (!newQText.trim()) return;
    const questionData: Partial<Question> = {
      id: editingId || Date.now().toString(),
      type: newQType,
      text: newQText,
    };
    if (newQType === QuestionType.MULTIPLE_CHOICE) {
      if (mcqOptions.some(opt => !opt.trim())) {
        alert("Vui lòng nhập đủ 4 đáp án!");
        return;
      }
      questionData.options = [...mcqOptions];
      questionData.correctAnswer = mcqCorrect;
    }
    if (editingId) {
      setQuestions(prev => prev.map(q => q.id === editingId ? (questionData as Question) : q));
      setEditingId(null);
    } else {
      setQuestions(prev => [...prev, questionData as Question]);
    }
    setNewQText('');
    setMcqOptions(['', '', '', '']);
    setMcqCorrect(0);
  };

  const clearAllStudents = () => {
    if(confirm("BẠN CÓ CHẮC CHẮN MUỐN XÓA TOÀN BỘ DANH SÁCH HỌC SINH KHÔNG? Hành động này không thể hoàn tác.")) {
      setStudents([]);
      setUsedStudentIds([]);
      setBulkInput('');
    }
  };

  const clearAllQuestions = () => {
    if(confirm("BẠN CÓ CHẮC CHẮN MUỐN XÓA TOÀN BỘ DANH SÁCH CÂU HỎI KHÔNG? Hành động này không thể hoàn tác.")) {
      setQuestions([]);
      setUsedQuestionIds([]);
      setEditingId(null);
    }
  };

  const exportForDrive = () => {
    const data = { 
      students, 
      questions, 
      timeLimit, 
      bgMusic: bgMusicUrl,
      successSound: successSoundUrl,
      failSound: failSoundUrl,
      lastModified: new Date().toISOString() 
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `magic_hat_config_${new Date().getTime()}.json`;
    link.click();
    setSyncStatus('synced');
    if(confirm("Lưu xong! Bạn có muốn mở Drive để tải lên tệp này không?")) window.open(GOOGLE_DRIVE_FOLDER_URL, '_blank');
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (json.students) setStudents(json.students);
        if (json.questions) setQuestions(json.questions);
        if (json.timeLimit) setTimeLimit(json.timeLimit);
        if (json.bgMusic) setBgMusicUrl(json.bgMusic);
        if (json.successSound) setSuccessSoundUrl(json.successSound);
        if (json.failSound) setFailSoundUrl(json.failSound);
        setSyncStatus('synced');
        alert("Khôi phục cấu hình và âm thanh thành công!");
      } catch (err) {
        alert("Lỗi định dạng tệp.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-between py-8 px-4 bg-[#1a1a2e] text-white overflow-x-hidden">
      {bgMusicUrl && <audio ref={audioRef} src={bgMusicUrl} loop />}

      <header className="z-10 text-center mb-4 relative">
        <h1 className="text-4xl md:text-6xl font-bold text-yellow-400 drop-shadow-lg flex items-center justify-center gap-4">
          <Sparkles className="w-10 h-10 text-yellow-400 animate-pulse" />
          Chiếc Nón Ma Thuật
        </h1>
        {syncStatus === 'synced' && (
          <div className="text-green-400 text-[10px] font-bold mt-1 flex items-center justify-center gap-1 uppercase tracking-widest">
            <Cloud className="w-3 h-3" /> Cloud Synced
          </div>
        )}
      </header>

      <main className="relative z-10 w-full max-w-6xl flex flex-col items-center">
        <div className="absolute top-0 right-0 p-4 flex flex-col items-end gap-2">
            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 text-[10px] font-bold">
                <span className="text-blue-400">HỌC SINH CÒN LẠI:</span> {students.length - usedStudentIds.length}/{students.length}
            </div>
            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 text-[10px] font-bold">
                <span className="text-purple-400">CÂU HỎI CÒN LẠI:</span> {questions.length - usedQuestionIds.length}/{questions.length}
            </div>
            <button 
              onClick={() => { if(confirm("Làm mới tất cả danh sách chờ?")) { setUsedStudentIds([]); setUsedQuestionIds([]); }}}
              className="mt-2 p-2 bg-red-500/20 hover:bg-red-500 text-white rounded-xl transition-all border border-red-500/30 flex items-center gap-2 text-[10px] font-bold"
            >
              <RotateCcw className="w-3 h-3" /> RESET VÒNG CHƠI
            </button>
        </div>

        <ClownStage gameState={gameState} tapCount={tapCount} studentName={selectedStudent?.name} />

        {gameState === GameState.IDLE && (
          <div className="flex flex-col items-center gap-4 mt-8">
            <button onClick={startMagic} className="px-12 py-5 bg-red-600 rounded-3xl shadow-[0_8px_0_rgb(153,27,27)] active:translate-y-2 active:shadow-none text-2xl font-bold flex items-center gap-4 transition-all hover:brightness-110">
              <Play className="w-8 h-8" /> BẮT ĐẦU PHÉP THUẬT
            </button>
            <div className="flex gap-4">
              <button onClick={() => setGameState(GameState.SETTINGS)} className="flex items-center gap-2 px-6 py-2 bg-blue-600/50 hover:bg-blue-600 rounded-xl font-bold transition-all border border-blue-400/30">
                <Settings className="w-4 h-4" /> Thiết lập
              </button>
              <button onClick={() => { setGameState(GameState.SETTINGS); setActiveTab('music'); }} className="flex items-center gap-2 px-6 py-2 bg-purple-600/50 hover:bg-purple-600 rounded-xl font-bold transition-all border border-purple-400/30">
                <Music className="w-4 h-4" /> Nhạc nền
              </button>
            </div>
          </div>
        )}
      </main>

      {gameState === GameState.QUESTIONING && currentQuestion && selectedStudent && (
        <QuestionModal 
          question={currentQuestion} 
          studentName={selectedStudent.name} 
          onFinish={handleFinishQuestion}
          timeLimit={timeLimit}
          customSuccessSound={successSoundUrl}
          customFailSound={failSoundUrl}
        />
      )}

      {gameState === GameState.RESULT && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
          <button onClick={resetGame} className="px-12 py-6 bg-yellow-400 text-blue-900 rounded-2xl font-black text-3xl flex items-center gap-4 shadow-[0_0_50px_rgba(253,224,71,0.3)] animate-pulse hover:scale-105 transition-transform">
            <RefreshCw className="w-10 h-10" /> LƯỢT TIẾP THEO
          </button>
        </div>
      )}

      {gameState === GameState.SETTINGS && (
        <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-white text-gray-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border-4 border-blue-500">
            <div className="flex border-b bg-gray-50 items-center pr-4">
              <button onClick={() => setActiveTab('students')} className={`flex-1 py-4 font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'students' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                <Users className="w-5 h-5" /> Học sinh
              </button>
              <button onClick={() => setActiveTab('questions')} className={`flex-1 py-4 font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'questions' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                <FileText className="w-5 h-5" /> Câu hỏi
              </button>
              <button onClick={() => setActiveTab('music')} className={`flex-1 py-4 font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'music' ? 'bg-purple-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                <Music className="w-5 h-5" /> Nhạc & Âm thanh
              </button>
              <button onClick={() => setActiveTab('cloud')} className={`flex-1 py-4 font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'cloud' ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                <Cloud className="w-5 h-5" /> Cloud
              </button>
              <div className="h-8 w-[1px] bg-gray-300 mx-4" />
              <button onClick={() => setGameState(GameState.IDLE)} className="p-2 hover:bg-red-50 text-red-500 rounded-full transition-colors"><X /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'music' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-purple-50 p-6 rounded-3xl border-2 border-purple-100 flex flex-col items-center text-center">
                      <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mb-4"><Music2 className="w-8 h-8 text-purple-600" /></div>
                      <h3 className="font-bold text-purple-900 mb-1">Nhạc nền</h3>
                      <input type="file" ref={musicInputRef} onChange={(e) => handleAudioUpload(e, setBgMusicUrl)} accept="audio/*" className="hidden" />
                      {!bgMusicUrl ? (
                        <button onClick={() => musicInputRef.current?.click()} className="w-full py-3 bg-purple-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2"><Upload className="w-4 h-4" /> TẢI LÊN</button>
                      ) : (
                        <div className="w-full space-y-2">
                          <div className="bg-white p-2 rounded-xl border flex items-center justify-between">
                            <Volume2 className="w-4 h-4 text-purple-600" /><span className="text-[10px] font-bold text-gray-600">Đã sẵn sàng</span>
                            <button onClick={() => setBgMusicUrl(null)} className="text-red-500 p-1 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="bg-green-50 p-6 rounded-3xl border-2 border-green-100 flex flex-col items-center text-center">
                      <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mb-4"><ThumbsUp className="w-8 h-8 text-green-600" /></div>
                      <h3 className="font-bold text-green-900 mb-1">Âm thanh ĐÚNG</h3>
                      <input type="file" ref={successInputRef} onChange={(e) => handleAudioUpload(e, setSuccessSoundUrl)} accept="audio/*" className="hidden" />
                      {!successSoundUrl ? (
                        <button onClick={() => successInputRef.current?.click()} className="w-full py-3 bg-green-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2"><Upload className="w-4 h-4" /> TẢI LÊN</button>
                      ) : (
                        <div className="w-full space-y-2">
                          <div className="bg-white p-2 rounded-xl border flex items-center justify-between">
                            <CheckCircle className="w-4 h-4 text-green-600" /><span className="text-[10px] font-bold text-gray-600">Đã sẵn sàng</span>
                            <button onClick={() => setSuccessSoundUrl(null)} className="text-red-500 p-1 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="bg-red-50 p-6 rounded-3xl border-2 border-red-100 flex flex-col items-center text-center">
                      <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mb-4"><ThumbsDown className="w-8 h-8 text-red-600" /></div>
                      <h3 className="font-bold text-red-900 mb-1">Âm thanh SAI</h3>
                      <input type="file" ref={failInputRef} onChange={(e) => handleAudioUpload(e, setFailSoundUrl)} accept="audio/*" className="hidden" />
                      {!failSoundUrl ? (
                        <button onClick={() => failInputRef.current?.click()} className="w-full py-3 bg-red-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2"><Upload className="w-4 h-4" /> TẢI LÊN</button>
                      ) : (
                        <div className="w-full space-y-2">
                          <div className="bg-white p-2 rounded-xl border flex items-center justify-between">
                            <X className="w-4 h-4 text-red-600" /><span className="text-[10px] font-bold text-gray-600">Đã sẵn sàng</span>
                            <button onClick={() => setFailSoundUrl(null)} className="text-red-500 p-1 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-2xl text-[10px] text-gray-500 italic text-center">
                    Lưu ý: Nhạc và âm thanh sẽ được lưu vào tệp cấu hình khi bạn xuất dữ liệu.
                  </div>
                </div>
              ) : activeTab === 'cloud' ? (
                <div className="space-y-6">
                  <div className="bg-green-50 p-6 rounded-3xl border-2 border-green-100 shadow-inner flex flex-col md:flex-row gap-6 items-center">
                    <div className="w-24 h-24 bg-white rounded-3xl shadow-md flex items-center justify-center border-2 border-green-200"><Database className="w-12 h-12 text-green-600" /></div>
                    <div className="flex-1 text-center md:text-left">
                      <h3 className="text-2xl font-bold text-green-900 mb-1">Lưu trữ & Khôi phục</h3>
                      <p className="text-sm text-gray-600 mb-4">Xuất tệp cấu hình bao gồm danh sách học sinh, câu hỏi và tất cả âm thanh.</p>
                      <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                        <button onClick={exportForDrive} className="px-5 py-2.5 bg-green-600 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg hover:bg-green-700 transition-all"><Save className="w-4 h-4" /> Xuất cấu hình (.json)</button>
                        <button onClick={() => fileInputRef.current?.click()} className="px-5 py-2.5 bg-white border-2 border-blue-500 text-blue-700 rounded-xl font-bold flex items-center gap-2"><Upload className="w-4 h-4" /> Nhập cấu hình</button>
                        <input type="file" ref={fileInputRef} onChange={importData} accept=".json" className="hidden" />
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeTab === 'students' ? (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-xl text-blue-900">Danh sách học sinh</h3>
                        {students.length > 0 && (
                          <button 
                            onClick={clearAllStudents}
                            className="text-red-500 text-xs font-bold flex items-center gap-1 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors border border-red-100"
                          >
                            <AlertTriangle className="w-3 h-3" /> XÓA TẤT CẢ
                          </button>
                        )}
                      </div>
                      <textarea value={bulkInput} onChange={e => setBulkInput(e.target.value)} placeholder="Dán danh sách tên học sinh..." className="w-full h-48 p-5 border-2 rounded-2xl outline-none text-sm bg-gray-50 shadow-inner" />
                      <button onClick={() => { 
                        const names = bulkInput.split('\n').map(n => n.trim()).filter(n => n);
                        setStudents(prev => [...prev, ...names.map(n => ({id: Date.now() + Math.random(), name: n}))]);
                        setBulkInput('');
                      }} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-xl">Thêm học sinh</button>
                    </div>
                    <div className="bg-gray-50 p-6 rounded-2xl border-2 border-gray-100 shadow-inner">
                      <div className="flex justify-between items-center mb-5 font-bold">Lớp hiện tại ({students.length})</div>
                      <div className="grid grid-cols-2 gap-3 max-h-[280px] overflow-y-auto pr-2">
                        {students.length === 0 ? (
                          <div className="col-span-2 text-center py-10 text-gray-400 text-sm italic">Danh sách trống</div>
                        ) : students.map(s => (
                          <div key={s.id} className="bg-white p-3 rounded-xl border flex justify-between items-center text-sm group hover:border-blue-300">
                            <span className={`truncate ${usedStudentIds.includes(s.id) ? 'text-gray-300 line-through' : ''}`}>{s.name}</span>
                            <div className="flex items-center gap-2">
                                {usedStudentIds.includes(s.id) && <CheckCircle className="w-3 h-3 text-green-500" />}
                                <X onClick={() => setStudents(prev => prev.filter(x => x.id !== s.id))} className="w-4 h-4 cursor-pointer text-gray-300 group-hover:text-red-500" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="bg-blue-50/50 p-6 rounded-2xl border-2 border-blue-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-blue-100 rounded-xl text-blue-600"><Clock className="w-6 h-6" /></div>
                      <div><h4 className="font-bold text-blue-900">Thời gian trả lời</h4><p className="text-xs text-gray-500">Số giây cho phép mỗi câu hỏi</p></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="number" min="5" max="120" value={timeLimit} onChange={(e) => setTimeLimit(Math.max(5, parseInt(e.target.value) || 5))} className="w-20 p-3 border-2 rounded-xl text-center font-bold outline-none focus:border-blue-500" />
                      <span className="font-bold text-gray-500">giây</span>
                    </div>
                  </div>
                  <div className={`p-8 rounded-3xl border-2 transition-all shadow-md ${editingId ? 'bg-yellow-50 border-yellow-200' : 'bg-blue-50 border-blue-100'}`}>
                    <h3 className="text-xl font-bold mb-5 flex items-center gap-3">{editingId ? <Edit2 className="w-6 h-6" /> : <PlusCircle className="w-6 h-6" />} {editingId ? 'Chỉnh sửa' : 'Thêm câu hỏi'}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                      <select value={newQType} onChange={e => setNewQType(e.target.value as QuestionType)} className="p-4 border-2 rounded-2xl bg-white font-bold outline-none text-sm">
                        <option value={QuestionType.MULTIPLE_CHOICE}>Trắc nghiệm</option>
                        <option value={QuestionType.OPEN_ENDED}>Câu hỏi mở</option>
                      </select>
                      <input type="text" placeholder="Nội dung câu hỏi..." value={newQText} onChange={e => setNewQText(e.target.value)} className="p-4 border-2 rounded-2xl bg-white outline-none text-sm font-medium" />
                    </div>
                    {newQType === QuestionType.MULTIPLE_CHOICE && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {mcqOptions.map((opt, idx) => (
                          <div key={idx} className={`flex items-center gap-3 p-3 rounded-xl border-2 ${mcqCorrect === idx ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'}`}>
                            <div onClick={() => setMcqCorrect(idx)} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold cursor-pointer ${mcqCorrect === idx ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-400'}`}>{String.fromCharCode(65 + idx)}</div>
                            <input type="text" placeholder={`Đáp án ${String.fromCharCode(65 + idx)}...`} value={opt} onChange={e => {
                              const newOpts = [...mcqOptions];
                              newOpts[idx] = e.target.value;
                              setMcqOptions(newOpts);
                            }} className="flex-1 bg-transparent outline-none text-sm" />
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-3">
                      <button onClick={handleSaveQuestion} className="flex-1 py-4 bg-green-600 text-white rounded-2xl font-bold shadow-xl">Lưu câu hỏi</button>
                      {editingId && <button onClick={() => setEditingId(null)} className="px-8 py-4 bg-gray-200 rounded-2xl font-bold">Hủy</button>}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center px-2">
                        <h4 className="font-bold text-gray-700">Ngân hàng câu hỏi ({questions.length})</h4>
                        {questions.length > 0 && (
                          <button 
                            onClick={clearAllQuestions}
                            className="text-red-500 text-xs font-bold flex items-center gap-1 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors border border-red-100"
                          >
                            <Trash2 className="w-3 h-3" /> XÓA TẤT CẢ CÂU HỎI
                          </button>
                        )}
                    </div>
                    <div className="max-h-[320px] overflow-y-auto pr-2 space-y-3">
                        {questions.length === 0 ? (
                          <div className="text-center py-10 text-gray-400 text-sm italic bg-gray-50 rounded-2xl border-2 border-dashed">Chưa có câu hỏi nào</div>
                        ) : questions.map(q => (
                          <div key={q.id} className="p-4 border-2 rounded-2xl flex justify-between items-center bg-gray-50 group hover:bg-white shadow-sm">
                            <span className={`text-sm font-semibold truncate ${usedQuestionIds.includes(q.id) ? 'text-gray-300 line-through' : ''}`}>{q.text}</span>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {usedQuestionIds.includes(q.id) && <CheckCircle className="w-5 h-5 text-green-500" />}
                              <button onClick={() => startEdit(q)} className="p-2 text-blue-500"><Edit2 className="w-5 h-5" /></button>
                              <button onClick={() => setQuestions(prev => prev.filter(x => x.id !== q.id))} className="p-2 text-red-400"><Trash2 className="w-5 h-5" /></button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-8 bg-gray-50 border-t flex justify-center">
              <button onClick={() => setGameState(GameState.IDLE)} className="px-24 py-4 bg-blue-600 text-white rounded-2xl font-black text-lg shadow-xl">XONG - CHƠI TIẾP</button>
            </div>
          </div>
        </div>
      )}

      <footer className="z-10 w-full max-w-6xl bg-white/5 backdrop-blur-sm p-4 rounded-3xl border border-white/10 mt-4 flex justify-between items-center shadow-2xl">
        <div className="flex-1">
          <h4 className="text-yellow-400 font-bold mb-2 text-xs uppercase tracking-widest flex items-center gap-2"><HelpCircle className="w-4 h-4" /> Lượt gần nhất</h4>
          <div className="flex flex-wrap gap-2">
            {history.length === 0 && <span className="text-white/30 text-[10px] italic">Chưa có ai tham gia...</span>}
            {history.map((h, i) => (
              <div key={i} className={`px-4 py-1.5 rounded-xl text-[10px] font-bold border flex items-center gap-2 ${h.correct ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                {h.name} {h.correct ? <CheckCircle className="w-3 h-3" /> : <X className="w-3 h-3" />}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-5 ml-6">
           {bgMusicUrl && (
             <div className="flex flex-col items-center gap-1 group">
               <div className="w-10 h-10 bg-purple-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-all">
                 <Music2 className="w-5 h-5 text-white animate-pulse" />
               </div>
               <span className="text-[9px] font-bold text-white/60">Music On</span>
             </div>
           )}
           <button onClick={() => { setGameState(GameState.SETTINGS); setActiveTab('cloud'); }} className="flex flex-col items-center gap-1 group">
             <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-all">
               <Cloud className="w-5 h-5 text-white" />
             </div>
             <span className="text-[9px] font-bold text-white/60">Cloud</span>
           </button>
        </div>
      </footer>
    </div>
  );
};

export default App;
