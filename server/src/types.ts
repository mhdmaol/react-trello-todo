import type { RowDataPacket } from 'mysql2/promise';

export const COLOR_LABELS = [
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
] as const;

export type ColorLabel = (typeof COLOR_LABELS)[number];

export interface Task {
  id: number;
  sectionId: number;
  title: string;
  description: string | null;
  colorLabel: ColorLabel | null;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Section {
  id: number;
  title: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface SectionWithTasks extends Section {
  tasks: Task[];
}

export interface BoardResponse {
  sections: SectionWithTasks[];
}

export type ErrorCode = 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INTERNAL_ERROR';

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string>;
  };
}

export interface SectionRow extends RowDataPacket {
  id: number;
  title: string;
  position: number;
  created_at: Date;
  updated_at: Date;
}

export interface TaskRow extends RowDataPacket {
  id: number;
  section_id: number;
  title: string;
  description: string | null;
  color_label: ColorLabel | null;
  is_completed: number;
  completed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}
