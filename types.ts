
export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  ORDERING = 'ORDERING',
  MATCHING = 'MATCHING',
  DRAG_DROP = 'DRAG_DROP',
  OPEN_ENDED = 'OPEN_ENDED'
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  // Trắc nghiệm
  options?: string[];
  correctAnswer?: number;
  // Sắp xếp
  items?: string[];
  correctOrder?: string[];
  // Nối từ
  matchingPairs?: { left: string; right: string }[];
  // Kéo thả
  template?: string; // Ví dụ: "Con [BLANK] thích ăn [BLANK]"
  blanks?: string[]; // Đáp án đúng cho các chỗ trống theo thứ tự
  bank?: string[]; // Tất cả các từ để chọn (bao gồm cả từ gây nhiễu)
}

export interface Student {
  id: number;
  name: string;
}

export enum GameState {
  IDLE = 'IDLE',
  WAND_TAPPING = 'WAND_TAPPING',
  STUDENT_REVEALED = 'STUDENT_REVEALED',
  QUESTIONING = 'QUESTIONING',
  RESULT = 'RESULT',
  SETTINGS = 'SETTINGS'
}
